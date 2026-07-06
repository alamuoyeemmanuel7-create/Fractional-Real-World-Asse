import { NavLink } from "react-router-dom";

interface NavbarProps {
  address: string | null;
  onConnect: () => void;
  connecting: boolean;
}

export function Navbar({ address, onConnect, connecting }: NavbarProps) {
  return (
    <header
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "1.25rem 2rem",
        borderBottom: "1px solid var(--ink-700)",
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: "0.6rem" }}>
        <span
          style={{
            fontFamily: "var(--font-display)",
            fontStyle: "italic",
            fontSize: "1.5rem",
            color: "var(--brass-300)",
          }}
        >
          Deed
        </span>
        <span style={{ fontSize: "0.75rem", color: "var(--ink-400)", letterSpacing: "0.08em" }}>
          FRACTIONAL ASSET REGISTRY
        </span>
      </div>

      <nav style={{ display: "flex", gap: "1.75rem", fontSize: "0.9rem" }}>
        {[
          { to: "/", label: "Register" },
          { to: "/transfer", label: "Transfer" },
          { to: "/admin", label: "Admin" },
        ].map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end
            style={({ isActive }) => ({
              color: isActive ? "var(--brass-300)" : "var(--paper-100)",
              textDecoration: "none",
              borderBottom: isActive ? "1px solid var(--brass-300)" : "1px solid transparent",
              paddingBottom: 2,
            })}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <button
        onClick={onConnect}
        disabled={connecting}
        style={{
          background: address ? "var(--ink-800)" : "var(--brass-500)",
          color: address ? "var(--paper-100)" : "var(--ink-950)",
          border: "1px solid var(--brass-500)",
          borderRadius: "var(--radius-sm)",
          padding: "0.5rem 1rem",
          fontFamily: "var(--font-mono)",
          fontSize: "0.8rem",
          cursor: connecting ? "wait" : "pointer",
        }}
      >
        {address ? `${address.slice(0, 4)}…${address.slice(-4)}` : connecting ? "Connecting…" : "Connect wallet"}
      </button>
    </header>
  );
}
