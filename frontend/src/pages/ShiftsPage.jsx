import { useEffect, useState } from "react";
import api from "../api/client";

export default function ShiftsPage({ user, onLogout, onSwitchPage }) {
  const [current, setCurrent] = useState(null);
  const [history, setHistory] = useState([]);
  const [openingLak, setOpeningLak] = useState("0");
  const [openingThb, setOpeningThb] = useState("0");
  const [openingUsd, setOpeningUsd] = useState("0");
  const [closingLak, setClosingLak] = useState("0");
  const [closingThb, setClosingThb] = useState("0");
  const [closingUsd, setClosingUsd] = useState("0");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadShifts() {
    setLoading(true);
    setError("");
    try {
      const [curRes, listRes] = await Promise.all([
        api.get("/shifts/current"),
        api.get("/shifts?limit=30"),
      ]);
      const active = curRes.data?.shift || null;
      setCurrent(active);
      setHistory(listRes.data || []);
      if (active?.expected) {
        setClosingLak(String(active.expected.LAK ?? 0));
        setClosingThb(String(active.expected.THB ?? 0));
        setClosingUsd(String(active.expected.USD ?? 0));
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load shifts");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadShifts();
  }, []);

  async function handleOpenShift(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await api.post("/shifts/open", {
        opening_lak: Number(openingLak || 0),
        opening_thb: Number(openingThb || 0),
        opening_usd: Number(openingUsd || 0),
        note: note.trim() || null,
      });
      setNote("");
      setMessage("Shift opened");
      await loadShifts();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to open shift");
    }
  }

  async function handleCloseShift(e) {
    e.preventDefault();
    if (!current) return;
    setError("");
    setMessage("");
    try {
      await api.post(`/shifts/${current.id}/close`, {
        closing_lak: Number(closingLak || 0),
        closing_thb: Number(closingThb || 0),
        closing_usd: Number(closingUsd || 0),
        note: note.trim() || null,
      });
      setNote("");
      setMessage(`Shift #${current.id} closed`);
      await loadShifts();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to close shift");
    }
  }

  const canManage = user?.role === "admin" || user?.role === "cashier";

  return (
    <div style={{ padding: 16, fontFamily: "sans-serif", maxWidth: 1120, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Shifts & Cash Drawer - {user.full_name}</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button onClick={() => onSwitchPage("pos")}>POS</button>
          <button onClick={() => onSwitchPage("barista")}>Barista Queue</button>
          <button onClick={() => onSwitchPage("menu-admin")}>Menu Admin</button>
          <button onClick={() => onSwitchPage("orders")}>Orders</button>
          <button onClick={() => onSwitchPage("reports")}>Reports</button>
          {user?.role === "admin" && (
            <button onClick={() => onSwitchPage("users")}>Users</button>
          )}
          <button onClick={() => onSwitchPage("settings")}>Settings</button>
          <button onClick={onLogout}>Logout</button>
        </div>
      </div>

      {message && <div style={{ color: "green", marginBottom: 10 }}>{message}</div>}
      {error && <div style={{ color: "crimson", marginBottom: 10 }}>{error}</div>}

      {!current ? (
        <form onSubmit={handleOpenShift} style={{ border: "1px solid #ccc", borderRadius: 8, padding: 16, marginBottom: 20 }}>
          <h3 style={{ marginTop: 0 }}>Open New Shift</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 8 }}>
            <label>
              Opening LAK
              <input type="number" step="any" value={openingLak} onChange={(e) => setOpeningLak(e.target.value)} style={{ width: "100%", padding: 8 }} />
            </label>
            <label>
              Opening THB
              <input type="number" step="any" value={openingThb} onChange={(e) => setOpeningThb(e.target.value)} style={{ width: "100%", padding: 8 }} />
            </label>
            <label>
              Opening USD
              <input type="number" step="any" value={openingUsd} onChange={(e) => setOpeningUsd(e.target.value)} style={{ width: "100%", padding: 8 }} />
            </label>
            <label>
              Note
              <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Morning shift" style={{ width: "100%", padding: 8 }} />
            </label>
          </div>
          <button type="submit" disabled={!canManage} style={{ marginTop: 12 }}>
            Open Shift
          </button>
        </form>
      ) : (
        <form onSubmit={handleCloseShift} style={{ border: "1px solid #ccc", borderRadius: 8, padding: 16, marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ margin: 0 }}>Active Shift #{current.id} (Opened by {current.opened_by})</h3>
            <button type="button" onClick={loadShifts} disabled={loading}>Refresh</button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginTop: 12, marginBottom: 14 }}>
            {["LAK", "THB", "USD"].map((cur) => (
              <div key={cur} style={{ border: "1px solid #eee", borderRadius: 6, padding: 10 }}>
                <strong>{cur}</strong>
                <div>Opening: {Number(current.opening?.[cur] || 0).toLocaleString()}</div>
                <div>Cash Sales: {Number(current.cash_sales?.[cur] || 0).toLocaleString()}</div>
                <div>Expected: {Number(current.expected?.[cur] || 0).toLocaleString()}</div>
              </div>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 8 }}>
            <label>
              Counted LAK
              <input type="number" step="any" value={closingLak} onChange={(e) => setClosingLak(e.target.value)} style={{ width: "100%", padding: 8 }} />
            </label>
            <label>
              Counted THB
              <input type="number" step="any" value={closingThb} onChange={(e) => setClosingThb(e.target.value)} style={{ width: "100%", padding: 8 }} />
            </label>
            <label>
              Counted USD
              <input type="number" step="any" value={closingUsd} onChange={(e) => setClosingUsd(e.target.value)} style={{ width: "100%", padding: 8 }} />
            </label>
            <label>
              Closing Note
              <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="End of shift note" style={{ width: "100%", padding: 8 }} />
            </label>
          </div>
          <button type="submit" disabled={!canManage} style={{ marginTop: 12 }}>
            Close & Reconcile Shift
          </button>
        </form>
      )}

      <h3>Shift History</h3>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #ccc", textAlign: "left" }}>
              <th style={{ padding: 8 }}>ID</th>
              <th style={{ padding: 8 }}>Status</th>
              <th style={{ padding: 8 }}>Opened By</th>
              <th style={{ padding: 8 }}>Expected (LAK/THB/USD)</th>
              <th style={{ padding: 8 }}>Variance (LAK/THB/USD)</th>
              <th style={{ padding: 8 }}>Opened At</th>
            </tr>
          </thead>
          <tbody>
            {history.map((s) => (
              <tr key={s.id} style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: 8 }}>#{s.id}</td>
                <td style={{ padding: 8 }}>{s.status}</td>
                <td style={{ padding: 8 }}>{s.opened_by}</td>
                <td style={{ padding: 8 }}>
                  {Number(s.expected?.LAK || 0).toLocaleString()} / {Number(s.expected?.THB || 0).toLocaleString()} / {Number(s.expected?.USD || 0).toLocaleString()}
                </td>
                <td style={{ padding: 8 }}>
                  {s.variance
                    ? `${Number(s.variance.LAK || 0).toLocaleString()} / ${Number(s.variance.THB || 0).toLocaleString()} / ${Number(s.variance.USD || 0).toLocaleString()}`
                    : "-"}
                </td>
                <td style={{ padding: 8 }}>{s.opened_at ? s.opened_at.replace("T", " ").slice(0, 19) : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
