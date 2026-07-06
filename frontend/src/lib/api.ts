const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  const body = await res.json();
  if (!res.ok) {
    throw new Error(body?.error?.message ?? body?.error ?? "Request failed");
  }
  return body as T;
}

export interface AssetInfo {
  name: string;
  value: string;
  totalSupply: string;
  valuePerShare: string;
}

export const api = {
  getAsset: () => request<AssetInfo>("/api/asset"),

  getBalance: (address: string) =>
    request<{ address: string; balance: string }>(`/api/asset/balance/${address}`),

  getAllowed: (address: string) =>
    request<{ address: string; allowed: boolean }>(`/api/asset/allowed/${address}`),

  buildTransfer: (from: string, to: string, amount: string) =>
    request<{ xdr: string }>("/api/tx/transfer", {
      method: "POST",
      body: JSON.stringify({ from, to, amount }),
    }),

  buildSetAllowed: (caller: string, who: string, allowed: boolean) =>
    request<{ xdr: string }>("/api/tx/set-allowed", {
      method: "POST",
      body: JSON.stringify({ caller, who, allowed }),
    }),

  buildRedeem: (caller: string, holder: string, amount: string) =>
    request<{ xdr: string }>("/api/tx/redeem", {
      method: "POST",
      body: JSON.stringify({ caller, holder, amount }),
    }),

  submitSigned: (signedXdr: string) =>
    request<{ hash: string; status: string }>("/api/submit", {
      method: "POST",
      body: JSON.stringify({ signedXdr }),
    }),
};
