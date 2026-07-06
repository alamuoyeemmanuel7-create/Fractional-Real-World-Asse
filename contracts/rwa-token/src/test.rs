#![cfg(test)]

use super::*;
use soroban_sdk::{testutils::Address as _, Env};

fn setup(env: &Env) -> (RwaTokenClient, Address, Address, Address) {
    let contract_id = env.register(RwaToken, ());
    let client = RwaTokenClient::new(env, &contract_id);

    let admin = Address::generate(env);
    let alice = Address::generate(env);
    let bob = Address::generate(env);

    client.initialize(
        &admin,
        &String::from_str(env, "123 Main St, Lagos - Unit A"),
        &1_000_000_00, // asset value: 1,000,000.00 (cents)
        &1_000_000_0000000, // total supply: 1,000,000 shares (7 decimals)
    );

    (client, admin, alice, bob)
}

#[test]
fn initializes_and_mints_to_admin() {
    let env = Env::default();
    env.mock_all_auths();

    let (client, admin, _, _) = setup(&env);

    assert_eq!(client.balance(&admin), 1_000_000_0000000);
    assert_eq!(client.total_supply(), 1_000_000_0000000);
}

#[test]
fn allowlisted_transfer_succeeds() {
    let env = Env::default();
    env.mock_all_auths();

    let (client, admin, alice, _) = setup(&env);

    client.set_allowed(&admin, &alice, &true);
    client.transfer(&admin, &alice, &1000_0000000);

    assert_eq!(client.balance(&alice), 1000_0000000);
    assert_eq!(client.balance(&admin), 999_000_0000000);
}

#[test]
#[should_panic(expected = "Error(Contract, #3)")] // NotAllowed
fn transfer_to_non_allowlisted_fails() {
    let env = Env::default();
    env.mock_all_auths();

    let (client, admin, alice, _) = setup(&env);
    // alice was never added to the allowlist
    client.transfer(&admin, &alice, &1000_0000000);
}

#[test]
fn redeem_burns_shares_and_reduces_supply() {
    let env = Env::default();
    env.mock_all_auths();

    let (client, admin, alice, _) = setup(&env);

    client.set_allowed(&admin, &alice, &true);
    client.transfer(&admin, &alice, &5000_0000000);
    client.redeem(&admin, &alice, &2000_0000000);

    assert_eq!(client.balance(&alice), 3000_0000000);
    assert_eq!(
        client.total_supply(),
        1_000_000_0000000 - 2000_0000000
    );
}

#[test]
fn value_per_share_reflects_supply_changes() {
    let env = Env::default();
    env.mock_all_auths();

    let (client, admin, alice, _) = setup(&env);

    let before = client.value_per_share();
    assert!(before > 0);

    client.set_allowed(&admin, &alice, &true);
    client.transfer(&admin, &alice, &100_000_0000000);
    client.redeem(&admin, &alice, &100_000_0000000);
    let after = client.value_per_share();
    // Same total asset value, fewer shares outstanding -> price per share rises.
    assert!(after > before);
}

#[test]
#[should_panic(expected = "Error(Contract, #5)")] // Unauthorized
fn non_admin_cannot_set_allowlist() {
    let env = Env::default();
    env.mock_all_auths();

    let (client, _, alice, bob) = setup(&env);
    client.set_allowed(&alice, &bob, &true);
}
