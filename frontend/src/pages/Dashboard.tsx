import { useEffect, useState } from "react";
import { api, AssetInfo } from "../lib/api";
import { Card } from "../components/Card";
import { LedgerEntry } from "../components/LedgerEntry";

// Contract stores 7-decimal-precision integers (Stellar convention).
// Divide by 10^7 to show a human-readable share count / value.
const SHARE_SCALE = 10_000_000;

function formatScaled(raw: string): string {
  const n = Number(BigInt(raw)) / SHARE_SCALE;
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

interface DashboardProps {
  address: string | null;
}

export function Dashboard({ address }: DashboardProps) {
  const [asset, setAsset] = useState<AssetInfo | null>(null);
  const [balance, setBalance] = useState<string | null>(null);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getAsset().then(setAsset).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!address) {
      setBalance(null);
      setAllowed(null);
      return;
    }
    api.getBalance(address).then((r) => setBalance(r.balance)).catch((e) => setError(e.message));
    api.getAllowed(address).then((r) => setAllowed(r.allowed)).catch((e) => setError(e.message));
  }, [address]);

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "3rem 1.5rem" }}>
      <p style={{ color: "var(--ink-400)", fontSize: "0.85rem", letterSpacing: "0.06em", marginBottom: "0.25rem" }}>
        REGISTER ENTRY
      </p>
      <h1 style={{ fontFamily: "var(--font-display)", fontSize: "2.25rem", margin: "0 0 2rem" }}>
        {asset?.name ?? (error ? "Unable to load asset" : "Loading asset…")}
      </h1>

      {error && (
        <p style={{ color: "var(--red-err)", fontSize: "0.9rem" }}>
          {error} — is the backend running and configured with a valid CONTRACT_ID?
        </p>
      )}

      {asset && (
        <Card title="Asset register">
          <LedgerEntry entryNo="01" label="Appraised value" value={formatScaled(asset.value)} suffix="(ref. currency)" />
          <hr className="ledger-rule" />
          <LedgerEntry entryNo="02" label="Shares outstanding" value={formatScaled(asset.totalSupply)} />
          <hr className="ledger-rule" />
          <LedgerEntry entryNo="03" label="Value per share" value={formatScaled(asset.valuePerShare)} />
        </Card>
      )}

      <div style={{ height: "1.5rem" }} />

      <Card title="Your holding">
        {!address && <p style={{ color: "var(--ink-400)" }}>Connect a wallet to see your position.</p>}
        {address && (
          <>
            <LedgerEntry entryNo="—" label="Shares held" value={balance ? formatScaled(balance) : "…"} />
            <hr className="ledger-rule" />
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", paddingTop: "0.5rem" }}>
              <span style={{ color: "var(--ink-400)", fontSize: "0.85rem" }}>Compliance status</span>
              <span
                style={{
                  fontSize: "0.75rem",
                  padding: "0.15rem 0.55rem",
                  borderRadius: "999px",
                  background: allowed ? "rgba(76,175,125,0.15)" : "rgba(217,115,108,0.15)",
                  color: allowed ? "var(--green-ok)" : "var(--red-err)",
                }}
              >
                {allowed === null ? "checking…" : allowed ? "Allowlisted" : "Not allowlisted"}
              </span>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
