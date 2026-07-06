
[![CI](https://github.com/alamuoyeemmanuel7-create/Fractional-Real-World-Asse/actions/workflows/ci.yml/badge.svg)](https://github.com/alamuoyeemmanuel7-create/Fractional-Real-World-Asse/actions/workflows/ci.yml)


# Deed — Fractional Real-World Asset Registry on Stellar

Deed is a small, full-stack dApp for tokenizing a real-world asset (property,
invoices, a fund — anything with an appraisable value) into fractional,
compliance-gated shares on [Stellar](https://stellar.org) using
[Soroban](https://soroban.stellar.org) smart contracts.

One asset per deployment. Transfers are restricted to an on-chain allowlist
(a simple compliance/KYC gate). An admin can redeem (burn) a holder's shares
once an off-chain payout has been confirmed.

## Architecture

```mermaid
flowchart LR
    subgraph Client
        FE["Frontend (React + Vite)"]
        WALLET["Freighter wallet\n(holds the private key)"]
    end

    subgraph Server
        BE["Backend (Express API)"]
    end

    subgraph Stellar
        RPC["Soroban RPC"]
        SC["RwaToken contract"]
    end

    FE -- "read asset info / balance" --> BE
    FE -- "request unsigned tx" --> BE
    BE -- "simulate / build tx" --> RPC
    RPC --> SC
    FE -- "sign tx" --> WALLET
    WALLET -- "signed tx back to" --> FE
    FE -- "submit signed tx" --> BE
    BE -- "send tx" --> RPC
```

**Key design decision:** the backend never touches a private key. It only
simulates read calls and builds *unsigned* transactions; the frontend hands
those to the user's wallet (Freighter) for signing, then routes the signed
envelope back through the backend to submit. This keeps custody entirely with
the user while still letting the backend do the RPC/XDR heavy lifting.

## Project layout

```
contracts/rwa-token/   Soroban smart contract (Rust) — the source of truth
backend/               Express + TypeScript API — reads chain state, builds txs
frontend/              React + Vite app — dashboard, transfer, admin UI
.github/workflows/     CI: tests/builds all three parts on every PR
```

## Quickstart

### 1. Deploy the contract (testnet)

```bash
rustup target add wasm32-unknown-unknown
cargo install --locked stellar-cli

cd contracts/rwa-token
cargo test
stellar contract build

stellar keys generate admin --network testnet --fund
stellar contract deploy \
  --wasm ../../target/wasm32-unknown-unknown/release/rwa_token.wasm \
  --source admin --network testnet
# → note the printed CONTRACT_ID

stellar contract invoke --id <CONTRACT_ID> --source admin --network testnet \
  -- initialize \
  --admin $(stellar keys address admin) \
  --asset_name "123 Main St, Lagos - Unit A" \
  --asset_value 100000000 \
  --total_supply 10000000000000
```

### 2. Run the backend

```bash
cd backend
cp .env.example .env
# fill in CONTRACT_ID and ADMIN_PUBLIC_KEY from step 1
npm install
npm run dev   # http://localhost:4000
```

### 3. Run the frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev   # http://localhost:5173
```

Install the [Freighter](https://www.freighter.app) extension, switch it to
testnet, fund an account, and connect from the navbar.

## Contract API summary

| Method | Caller | Effect |
|---|---|---|
| `initialize` | admin (once) | mints full supply, sets asset metadata |
| `set_allowed` | admin | add/remove an address from the compliance allowlist |
| `transfer` | holder | move shares; blocked unless both sides are allowlisted |
| `redeem` | admin | burn a holder's shares after off-chain settlement |
| `balance`, `is_allowed`, `total_supply`, `value_per_share`, `asset_info` | anyone | read-only views |

Full contract source: [`contracts/rwa-token/src/lib.rs`](contracts/rwa-token/src/lib.rs).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) — issues and PRs welcome, especially
around the "good first issues" list there (allowance flow, oracle
integration, transfer history/indexer).

## License

MIT — see [LICENSE](LICENSE).
