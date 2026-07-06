import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  network: (process.env.STELLAR_NETWORK ?? "testnet") as
    | "testnet"
    | "futurenet"
    | "mainnet",
  rpcUrl: required("SOROBAN_RPC_URL"),
  contractId: required("CONTRACT_ID"),
  adminPublicKey: required("ADMIN_PUBLIC_KEY"),
  port: Number(process.env.PORT ?? 4000),
  corsOrigin: (process.env.CORS_ORIGIN ?? "http://localhost:5173").split(","),
};

export const NETWORK_PASSPHRASE: Record<string, string> = {
  testnet: "Test SDF Network ; September 2015",
  futurenet: "Test SDF Future Network ; October 2022",
  mainnet: "Public Global Stellar Network ; September 2015",
};
