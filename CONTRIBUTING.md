# Contributing to Deed

Thanks for considering a contribution. This project is small on purpose —
please keep that in mind when proposing changes: prefer extending an existing
piece cleanly over adding new layers of abstraction.

## Project layout

```
contracts/rwa-token/   Soroban smart contract (Rust)
backend/                Express API — builds unsigned transactions, reads chain state
frontend/               React app — wallet connect, dashboard, transfer, admin
```

## Getting set up

1. **Contracts**
   ```bash
   rustup target add wasm32-unknown-unknown
   cargo install --locked stellar-cli
   cd contracts/rwa-token
   cargo test
   ```

2. **Backend**
   ```bash
   cd backend
   cp .env.example .env   # fill in CONTRACT_ID, ADMIN_PUBLIC_KEY, etc.
   npm install
   npm run dev
   ```

3. **Frontend**
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```

You'll also want the [Freighter](https://www.freighter.app) browser extension
for wallet signing, and a funded testnet account (`stellar keys generate ... --fund`).

## Making a change

1. Open an issue first for anything non-trivial (new endpoints, contract
   changes, schema changes) so we can agree on the approach before you write code.
2. Branch from `main`, keep PRs focused on one thing.
3. Contract changes must include or update tests in `contracts/rwa-token/src/test.rs`.
4. Backend/frontend changes should keep the existing code style (no new
   formatting tools without discussion — plain Prettier defaults are fine).
5. Run the relevant test/build commands locally before opening a PR; CI runs
   the same checks (`.github/workflows/ci.yml`) on all three parts.

## Commit style

Plain, descriptive messages are fine — no enforced convention. Reference the
issue number if there is one (`Fixes #12`).

## Good first issues

- Add an `approve`/`allowance` flow to the contract for marketplace-style transfers
- Add pagination/history (list of past transfers) via a lightweight indexer
- Replace inline styles in the frontend with a proper stylesheet/CSS modules
- Add a price oracle integration (e.g. Reflector) instead of the static asset value

## Code of conduct

Be respectful, assume good faith, keep discussion technical. Anything else,
open an issue and a maintainer will step in.
