/**
 * Thin wrapper around @stellar/stellar-sdk for talking to the RWA Token
 * Soroban contract.
 *
 * Design choice: the backend NEVER holds a user's signing key. For any
 * state-changing call (transfer, set_allowed, redeem) it builds an unsigned
 * transaction (XDR) and returns it to the frontend, which signs it with the
 * user's wallet (e.g. Freighter) and submits it. Read-only calls (balance,
 * asset_info, value_per_share) are simulated here directly since they don't
 * require a signature.
 */
import {
  Contract,
  rpc as SorobanRpc,
  TransactionBuilder,
  Networks,
  nativeToScVal,
  scValToNative,
  Address,
  Account,
  BASE_FEE,
} from "@stellar/stellar-sdk";
import { config, NETWORK_PASSPHRASE } from "./config.js";

const server = new SorobanRpc.Server(config.rpcUrl, { allowHttp: config.rpcUrl.startsWith("http://") });
const networkPassphrase = NETWORK_PASSPHRASE[config.network] ?? Networks.TESTNET;
const contract = new Contract(config.contractId);

/** Simulate a read-only contract call and decode the result. No signature needed. */
async function simulateRead(method: string, args: unknown[] = []) {
  // A throwaway source account is fine for simulation-only calls.
  const sourceAccount = new Account(config.adminPublicKey, "0");

  const tx = new TransactionBuilder(sourceAccount, {
    fee: BASE_FEE,
    networkPassphrase,
  })
    .addOperation(contract.call(method, ...args.map(toScVal)))
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);

  if (SorobanRpc.Api.isSimulationError(sim)) {
    throw new Error(`Simulation failed for ${method}: ${sim.error}`);
  }
  if (!sim.result) {
    throw new Error(`No result returned for ${method}`);
  }
  return scValToNative(sim.result.retval);
}

/** Build (but don't sign) a transaction invoking a state-changing method. */
async function buildUnsignedTx(sourcePublicKey: string, method: string, args: unknown[]) {
  const sourceAccount = await server.getAccount(sourcePublicKey);

  const tx = new TransactionBuilder(sourceAccount, {
    fee: BASE_FEE,
    networkPassphrase,
  })
    .addOperation(contract.call(method, ...args.map(toScVal)))
    .setTimeout(60)
    .build();

  const prepared = await server.prepareTransaction(tx);
  return prepared.toXDR();
}

/** Best-effort conversion of plain JS values to ScVal. Extend as needed. */
function toScVal(value: unknown) {
  if (typeof value === "string" && value.startsWith("G") && value.length === 56) {
    return new Address(value).toScVal();
  }
  if (typeof value === "boolean") {
    return nativeToScVal(value, { type: "bool" });
  }
  if (typeof value === "bigint" || typeof value === "number") {
    return nativeToScVal(value, { type: "i128" });
  }
  return nativeToScVal(value);
}

export const RwaContract = {
  async assetInfo(): Promise<{ name: string; value: string }> {
    const [name, value] = await simulateRead("asset_info");
    return { name, value: value.toString() };
  },

  async totalSupply(): Promise<string> {
    const result = await simulateRead("total_supply");
    return result.toString();
  },

  async valuePerShare(): Promise<string> {
    const result = await simulateRead("value_per_share");
    return result.toString();
  },

  async balanceOf(address: string): Promise<string> {
    const result = await simulateRead("balance", [address]);
    return result.toString();
  },

  async isAllowed(address: string): Promise<boolean> {
    return simulateRead("is_allowed", [address]);
  },

  async buildTransfer(from: string, to: string, amount: string): Promise<string> {
    return buildUnsignedTx(from, "transfer", [from, to, BigInt(amount)]);
  },

  async buildSetAllowed(caller: string, who: string, allowed: boolean): Promise<string> {
    return buildUnsignedTx(caller, "set_allowed", [caller, who, allowed]);
  },

  async buildRedeem(caller: string, holder: string, amount: string): Promise<string> {
    return buildUnsignedTx(caller, "redeem", [caller, holder, BigInt(amount)]);
  },
};

export { server, networkPassphrase };
