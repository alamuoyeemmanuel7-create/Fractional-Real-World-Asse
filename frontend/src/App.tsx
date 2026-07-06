import { useState } from "react";
import { Routes, Route } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { Dashboard } from "./pages/Dashboard";
import { Transfer } from "./pages/Transfer";
import { Admin } from "./pages/Admin";
import { connectWallet } from "./lib/wallet";

export default function App() {
  const [address, setAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  async function handleConnect() {
    setConnecting(true);
    setConnectError(null);
    try {
      const state = await connectWallet();
      setAddress(state.address);
    } catch (err) {
      setConnectError((err as Error).message);
    } finally {
      setConnecting(false);
    }
  }

  return (
    <div style={{ minHeight: "100%", display: "flex", flexDirection: "column" }}>
      <Navbar address={address} onConnect={handleConnect} connecting={connecting} />
      {connectError && (
        <p style={{ color: "var(--red-err)", textAlign: "center", fontSize: "0.85rem", margin: "0.75rem 0 0" }}>
          {connectError}
        </p>
      )}
      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<Dashboard address={address} />} />
          <Route path="/transfer" element={<Transfer address={address} />} />
          <Route path="/admin" element={<Admin address={address} />} />
        </Routes>
      </main>
    </div>
  );
}
