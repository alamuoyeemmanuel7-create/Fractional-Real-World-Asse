/**
 * Minimal Freighter wallet integration.
 *
 * Freighter is a browser-extension Stellar wallet — this is the most common
 * signer for Soroban dApps. Swapping in another wallet (Albedo, xBull, or
 * a wallet-selector library like Stellar Wallets Kit) only requires changing
 * this file; nothing else in the app depends on Freighter directly.
 */
import {
  isConnected,
  isAllowed,
  setAllowed,
  requestAccess,
  getAddress,
  signTransaction,
} from "@stellar/freighter-api";

export interface WalletState {
  connected: boolean;
  address: string | null;
}

export async function connectWallet(): Promise<WalletState> {
  const connected = await isConnected();
  if (!connected.isConnected) {
    throw new Error("Freighter is not installed. Get it at https://www.freighter.app");
  }

  const allowed = await isAllowed();
  if (!allowed.isAllowed) {
    const access = await requestAccess();
    if (access.error) {
      throw new Error(access.error);
    }
  } else {
    await setAllowed();
  }

  const { address, error } = await getAddress();
  if (error) throw new Error(error);

  return { connected: true, address };
}

/** Ask the connected wallet to sign an unsigned transaction XDR string. */
export async function signXdr(xdr: string, networkPassphrase: string): Promise<string> {
  const result = await signTransaction(xdr, { networkPassphrase });
  if (result.error) {
    throw new Error(result.error);
  }
  return result.signedTxXdr;
}
