import { PropsWithChildren } from "react";

export function Card({ title, children }: PropsWithChildren<{ title?: string }>) {
  return (
    <div
      style={{
        background: "var(--ink-900)",
        border: "1px solid var(--ink-700)",
        borderRadius: "var(--radius-md)",
        padding: "1.75rem",
      }}
    >
      {title && (
        <h2
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 600,
            fontSize: "1.15rem",
            margin: "0 0 0.5rem",
            color: "var(--paper-100)",
          }}
        >
          {title}
        </h2>
      )}
      {children}
    </div>
  );
}
