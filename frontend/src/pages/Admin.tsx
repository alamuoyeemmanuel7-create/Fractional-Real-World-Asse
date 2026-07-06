import { FormEvent, useState } from "react";
import { api } from "../lib/api";
import { signXdr } from "../lib/wallet";
import { Card } from "../components/Card";

const NETWORK_PASSPHRASE = "Test SDF Network ; September 2015"; // testnet default

interface AdminProps {
  address: string | null;
}

async function signAndSubmit(xdr: string): Promise<string> {
  const signed = await signXdr(xdr, NETWORK_PASSPHRASE);
  const result = await api.submitSigned(signed);
  return result.hash;
}

export function Admin({ address }: AdminProps) {
  return (
    <div style={{ maxWidth: 560, margin: "0 auto", padding: "3rem 1.5rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: "2rem", marginBottom: "0.25rem" }}>Admin</h1>
        <p style={{ color: "var(--ink-400)", fontSize: "0.85rem" }}>
          These calls are enforced on-chain — the contract rejects them unless the connected wallet is the registered admin.
        </p>
      </div>

      <AllowlistForm address={address} />
      <RedeemForm address={address} />
    </div>
  );
}

function AllowlistForm({ address }: { address: string | null }) {
  const [who, setWho] = useState("");
  const [allowed, setAllowed] = useState(true);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!address) return setMessage({ kind: "err", text: "Connect a wallet first." });
    setBusy(true);
    setMessage(null);
    try {
      const { xdr } = await api.buildSetAllowed(address, who, allowed);
      const hash = await signAndSubmit(xdr);
      setMessage({ kind: "ok", text: `Updated — tx ${hash.slice(0, 10)}…` });
    } catch (err) {
      setMessage({ kind: "err", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Manage allowlist">
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
        <input
          className="mono"
          value={who}
          onChange={(e) => setWho(e.target.value)}
          placeholder="Holder address (G...)"
          required
          style={inputStyle}
        />
        <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", color: "var(--ink-400)" }}>
          <input type="checkbox" checked={allowed} onChange={(e) => setAllowed(e.target.checked)} />
          Grant access (uncheck to revoke)
        </label>
        <button type="submit" disabled={busy} style={buttonStyle}>
          {busy ? "Submitting…" : "Update allowlist"}
        </button>
      </form>
      {message && (
        <p style={{ color: message.kind === "ok" ? "var(--green-ok)" : "var(--red-err)", fontSize: "0.85rem", marginTop: "0.75rem" }}>
          {message.text}
        </p>
      )}
    </Card>
  );
}

function RedeemForm({ address }: { address: string | null }) {
  const [holder, setHolder] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!address) return setMessage({ kind: "err", text: "Connect a wallet first." });
    setBusy(true);
    setMessage(null);
    try {
      const { xdr } = await api.buildRedeem(address, holder, amount);
      const hash = await signAndSubmit(xdr);
      setMessage({ kind: "ok", text: `Redeemed — tx ${hash.slice(0, 10)}…` });
    } catch (err) {
      setMessage({ kind: "err", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Confirm redemption">
      <p style={{ color: "var(--ink-400)", fontSize: "0.8rem", marginTop: 0 }}>
        Use this only after off-chain settlement (payout) to the holder has been confirmed. This burns their shares and reduces total supply.
      </p>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
        <input
          className="mono"
          value={holder}
          onChange={(e) => setHolder(e.target.value)}
          placeholder="Holder address (G...)"
          required
          style={inputStyle}
        />
        <input
          className="mono"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Amount (stroop units)"
          required
          inputMode="numeric"
          style={inputStyle}
        />
        <button type="submit" disabled={busy} style={buttonStyle}>
          {busy ? "Submitting…" : "Redeem shares"}
        </button>
      </form>
      {message && (
        <p style={{ color: message.kind === "ok" ? "var(--green-ok)" : "var(--red-err)", fontSize: "0.85rem", marginTop: "0.75rem" }}>
          {message.text}
        </p>
      )}
    </Card>
  );
}

const inputStyle = {
  background: "var(--ink-800)",
  border: "1px solid var(--ink-700)",
  borderRadius: "var(--radius-sm)",
  color: "var(--paper-100)",
  padding: "0.6rem 0.75rem",
  fontSize: "0.9rem",
};

const buttonStyle = {
  background: "var(--brass-500)",
  color: "var(--ink-950)",
  border: "none",
  borderRadius: "var(--radius-sm)",
  padding: "0.7rem 1rem",
  fontWeight: 600,
  cursor: "pointer",
};
