import { FormEvent, useState } from "react";
import { api } from "../lib/api";
import { signXdr } from "../lib/wallet";
import { Card } from "../components/Card";

const NETWORK_PASSPHRASE = "Test SDF Network ; September 2015"; // testnet default

interface TransferProps {
  address: string | null;
}

type Status = { kind: "idle" } | { kind: "pending"; message: string } | { kind: "done"; hash: string } | { kind: "error"; message: string };

export function Transfer({ address }: TransferProps) {
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!address) {
      setStatus({ kind: "error", message: "Connect a wallet first." });
      return;
    }
    try {
      setStatus({ kind: "pending", message: "Building transaction…" });
      const { xdr } = await api.buildTransfer(address, to, amount);

      setStatus({ kind: "pending", message: "Waiting for wallet signature…" });
      const signed = await signXdr(xdr, NETWORK_PASSPHRASE);

      setStatus({ kind: "pending", message: "Submitting to network…" });
      const result = await api.submitSigned(signed);

      setStatus({ kind: "done", hash: result.hash });
    } catch (err) {
      setStatus({ kind: "error", message: (err as Error).message });
    }
  }

  return (
    <div style={{ maxWidth: 520, margin: "0 auto", padding: "3rem 1.5rem" }}>
      <h1 style={{ fontFamily: "var(--font-display)", fontSize: "2rem", marginBottom: "1.5rem" }}>Transfer shares</h1>

      <Card>
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.85rem", color: "var(--ink-400)" }}>
            Recipient address
            <input
              className="mono"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="G..."
              required
              style={inputStyle}
            />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem", fontSize: "0.85rem", color: "var(--ink-400)" }}>
            Amount (shares, 7-decimal stroop units)
            <input
              className="mono"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="10000000 = 1 share"
              required
              inputMode="numeric"
              style={inputStyle}
            />
          </label>

          <button type="submit" disabled={status.kind === "pending"} style={buttonStyle}>
            {status.kind === "pending" ? status.message : "Sign & send"}
          </button>
        </form>

        {status.kind === "done" && (
          <p style={{ color: "var(--green-ok)", fontSize: "0.85rem", marginTop: "1rem" }} className="mono">
            Submitted — tx {status.hash.slice(0, 10)}…
          </p>
        )}
        {status.kind === "error" && (
          <p style={{ color: "var(--red-err)", fontSize: "0.85rem", marginTop: "1rem" }}>{status.message}</p>
        )}
        {!address && (
          <p style={{ color: "var(--ink-400)", fontSize: "0.8rem", marginTop: "1rem" }}>
            Both sender and recipient must be allowlisted, or the contract will reject this transfer.
          </p>
        )}
      </Card>
    </div>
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
  marginTop: "0.5rem",
};
