#![no_std]
//! RWA Token — a fractional real-world-asset token contract for Soroban.
//!
//! Scope (intentionally kept small):
//!   - One asset per contract instance (e.g. one building, one invoice pool).
//!   - Admin mints the total supply once at initialization.
//!   - Transfers are gated by an on-chain allowlist (simple KYC/compliance stand-in).
//!   - Holders can redeem (burn) shares for an off-chain/real payout that the
//!     admin confirms and settles — the contract just tracks entitlement,
//!     it does not move real-world money itself.
//!
//! This is deliberately NOT a full SEP-41 fungible token (no allowances/approve
//! flow) to keep it small. It's a good base to extend later if you want that.

use soroban_sdk::{contract, contractimpl, contracttype, panic_with_error, Address, Env, String, contracterror};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NotInitialized = 1,
    AlreadyInitialized = 2,
    NotAllowed = 3,
    InsufficientBalance = 4,
    Unauthorized = 5,
    InvalidAmount = 6,
}

#[derive(Clone)]
#[contracttype]
pub enum DataKey {
    Admin,
    AssetName,
    AssetValue,   // total appraised value, in smallest unit of a reference currency (e.g. cents)
    TotalSupply,
    Balance(Address),
    Allowed(Address),
    Redeemed(Address), // cumulative shares redeemed by this address, kept for audit trail
}

const SHARE_DECIMALS: u32 = 7; // matches Stellar's standard 7-decimal precision

#[contract]
pub struct RwaToken;

#[contractimpl]
impl RwaToken {
    /// One-time setup. Mints the full supply to `admin`.
    ///
    /// `asset_name` — human-readable label, e.g. "123 Main St, Lagos - Unit A"
    /// `asset_value` — appraised value of the whole asset (smallest unit of your
    ///                 reference currency, e.g. cents if USD)
    /// `total_supply` — total number of fractional shares to mint (7 decimals implied)
    pub fn initialize(
        env: Env,
        admin: Address,
        asset_name: String,
        asset_value: i128,
        total_supply: i128,
    ) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic_with_error!(&env, Error::AlreadyInitialized);
        }
        if total_supply <= 0 || asset_value <= 0 {
            panic_with_error!(&env, Error::InvalidAmount);
        }

        admin.require_auth();

        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::AssetName, &asset_name);
        env.storage().instance().set(&DataKey::AssetValue, &asset_value);
        env.storage().instance().set(&DataKey::TotalSupply, &total_supply);

        // Admin starts allowed by default, and holds the full initial supply.
        env.storage().instance().set(&DataKey::Allowed(admin.clone()), &true);
        env.storage().instance().set(&DataKey::Balance(admin), &total_supply);
    }

    /// Admin-only: add or remove an address from the compliance allowlist.
    /// A holder cannot send OR receive shares while not allowed.
    pub fn set_allowed(env: Env, caller: Address, who: Address, allowed: bool) {
        Self::require_admin(&env, &caller);
        env.storage().instance().set(&DataKey::Allowed(who), &allowed);
    }

    /// View: is this address currently allowed to hold/transfer shares?
    pub fn is_allowed(env: Env, who: Address) -> bool {
        env.storage().instance().get(&DataKey::Allowed(who)).unwrap_or(false)
    }

    /// View: current share balance of an address.
    pub fn balance(env: Env, who: Address) -> i128 {
        env.storage().instance().get(&DataKey::Balance(who)).unwrap_or(0)
    }

    /// Transfer shares from `from` to `to`. Both parties must be on the allowlist.
    pub fn transfer(env: Env, from: Address, to: Address, amount: i128) {
        from.require_auth();

        if amount <= 0 {
            panic_with_error!(&env, Error::InvalidAmount);
        }
        if !Self::is_allowed(env.clone(), from.clone()) || !Self::is_allowed(env.clone(), to.clone()) {
            panic_with_error!(&env, Error::NotAllowed);
        }

        let from_balance = Self::balance(env.clone(), from.clone());
        if from_balance < amount {
            panic_with_error!(&env, Error::InsufficientBalance);
        }

        let to_balance = Self::balance(env.clone(), to.clone());

        env.storage().instance().set(&DataKey::Balance(from), &(from_balance - amount));
        env.storage().instance().set(&DataKey::Balance(to), &(to_balance + amount));
    }

    /// Redeem (burn) shares. Call this once the admin/custodian has confirmed
    /// off-chain settlement (e.g. wired the holder their portion of a sale).
    /// Kept separate from `transfer` so redemption is auditable and admin-gated.
    pub fn redeem(env: Env, caller: Address, holder: Address, amount: i128) {
        Self::require_admin(&env, &caller);

        if amount <= 0 {
            panic_with_error!(&env, Error::InvalidAmount);
        }

        let balance = Self::balance(env.clone(), holder.clone());
        if balance < amount {
            panic_with_error!(&env, Error::InsufficientBalance);
        }

        let supply: i128 = env.storage().instance().get(&DataKey::TotalSupply).unwrap();

        env.storage().instance().set(&DataKey::Balance(holder.clone()), &(balance - amount));
        env.storage().instance().set(&DataKey::TotalSupply, &(supply - amount));

        let redeemed: i128 = env
            .storage()
            .instance()
            .get(&DataKey::Redeemed(holder.clone()))
            .unwrap_or(0);
        env.storage()
            .instance()
            .set(&DataKey::Redeemed(holder), &(redeemed + amount));
    }

    /// View: total shares still outstanding (decreases as redemptions happen).
    pub fn total_supply(env: Env) -> i128 {
        env.storage().instance().get(&DataKey::TotalSupply).unwrap_or(0)
    }

    /// View: asset metadata, useful for wallets/explorers.
    pub fn asset_info(env: Env) -> (String, i128) {
        let name: String = env.storage().instance().get(&DataKey::AssetName).unwrap();
        let value: i128 = env.storage().instance().get(&DataKey::AssetValue).unwrap();
        (name, value)
    }

    /// View: current implied value per share (asset_value / total_supply),
    /// scaled by SHARE_DECIMALS for precision. Simple on-chain "price feed"
    /// substitute — swap for a real oracle (e.g. Reflector) later if you extend this.
    pub fn value_per_share(env: Env) -> i128 {
        let value: i128 = env.storage().instance().get(&DataKey::AssetValue).unwrap();
        let supply: i128 = Self::total_supply(env.clone());
        if supply == 0 {
            return 0;
        }
        (value * 10i128.pow(SHARE_DECIMALS)) / supply
    }

    fn require_admin(env: &Env, caller: &Address) {
        caller.require_auth();
        let admin: Address = env
            .storage()
            .instance()
            .get(&DataKey::Admin)
            .unwrap_or_else(|| panic_with_error!(env, Error::NotInitialized));
        if &admin != caller {
            panic_with_error!(env, Error::Unauthorized);
        }
    }
}

#[cfg(test)]
mod test;
