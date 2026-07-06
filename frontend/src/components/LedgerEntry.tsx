interface LedgerEntryProps {
  entryNo: string;
  label: string;
  value: string;
  suffix?: string;
}

/**
 * A single line in the "deed register" — the recurring visual device used
 * across the dashboard. Modeled on how a real land registry lists entries:
 * an entry number, a label, and a recorded value, divided by a brass tick.
 */
export function LedgerEntry({ entryNo, label, value, suffix }: LedgerEntryProps) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: "1rem", padding: "0.85rem 0" }}>
      <span
        className="mono"
        style={{ color: "var(--brass-500)", fontSize: "0.75rem", width: "2.5rem", flexShrink: 0 }}
      >
        {entryNo}
      </span>
      <span style={{ color: "var(--ink-400)", fontSize: "0.85rem", width: "11rem", flexShrink: 0 }}>
        {label}
      </span>
      <span className="mono" style={{ fontSize: "1.1rem", color: "var(--paper-100)" }}>
        {value}
        {suffix && (
          <span style={{ color: "var(--ink-400)", fontSize: "0.8rem", marginLeft: "0.35rem" }}>
            {suffix}
          </span>
        )}
      </span>
    </div>
  );
}
