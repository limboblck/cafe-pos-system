import { useEffect, useState } from "react";
import api from "../api/client";

export default function OrdersPage({ user, onLogout, onSwitchPage }) {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [status, setStatus] = useState("all");
  const [queueSearch, setQueueSearch] = useState("");
  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadOrders() {
    setLoading(true);
    setError("");
    try {
      const params = { limit: 150 };
      if (date) params.date = date;
      if (status && status !== "all") params.status = status;
      if (queueSearch.trim()) params.queue_no = Number(queueSearch.trim());

      const { data } = await api.get("/orders", { params });
      setOrders(data);
      if (selected) {
        const refreshed = data.find((o) => o.id === selected.id) || null;
        setSelected(refreshed);
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, [date, status]);

  async function openReceipt(orderId) {
    setError("");
    try {
      const { data } = await api.get(`/orders/${orderId}`);
      setSelected(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load order detail");
    }
  }

  async function handleVoid(orderId) {
    setError("");
    setMessage("");
    try {
      await api.post(`/orders/${orderId}/void`);
      setMessage(`Order #${orderId} voided`);
      await loadOrders();
      await openReceipt(orderId);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to void order");
    }
  }

  function handlePrint() {
    window.print();
  }

  const canVoid = user?.role === "admin" || user?.role === "cashier";

  return (
    <div style={{ padding: 16, fontFamily: "sans-serif", maxWidth: 1120, margin: "0 auto" }}>
      <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Orders & Receipts - {user.full_name}</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button onClick={() => onSwitchPage("pos")}>POS</button>
          <button onClick={() => onSwitchPage("barista")}>Barista Queue</button>
          <button onClick={() => onSwitchPage("menu-admin")}>Menu Admin</button>
          <button onClick={() => onSwitchPage("reports")}>Reports</button>
          {user?.role === "admin" && (
            <button onClick={() => onSwitchPage("users")}>Users</button>
          )}
          <button onClick={() => onSwitchPage("shifts")}>Shifts</button>
          <button onClick={() => onSwitchPage("settings")}>Settings</button>
          <button onClick={onLogout}>Logout</button>
        </div>
      </div>

      <div className="no-print" style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="completed">completed</option>
          <option value="preparing">preparing</option>
          <option value="ready">ready</option>
          <option value="voided">voided</option>
        </select>
        <input
          type="number"
          placeholder="Queue #..."
          value={queueSearch}
          onChange={(e) => setQueueSearch(e.target.value)}
          style={{ width: 120 }}
        />
        <button onClick={loadOrders} disabled={loading}>
          {loading ? "Loading..." : "Search"}
        </button>
        <button onClick={() => { setDate(""); setStatus("all"); setQueueSearch(""); }}>
          Reset
        </button>
      </div>

      {message && <div className="no-print" style={{ color: "green", marginBottom: 10 }}>{message}</div>}
      {error && <div className="no-print" style={{ color: "crimson", marginBottom: 10 }}>{error}</div>}

      <div style={{ display: "grid", gridTemplateColumns: selected ? "1.4fr 1fr" : "1fr", gap: 16 }}>
        <div className="no-print" style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #ccc", textAlign: "left" }}>
                <th style={{ padding: 8 }}>ID</th>
                <th style={{ padding: 8 }}>Queue</th>
                <th style={{ padding: 8 }}>Status</th>
                <th style={{ padding: 8 }}>Total</th>
                <th style={{ padding: 8 }}>Created</th>
                <th style={{ padding: 8 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr
                  key={o.id}
                  style={{
                    borderBottom: "1px solid #eee",
                    background: selected?.id === o.id ? "#f5f8ff" : "transparent",
                  }}
                >
                  <td style={{ padding: 8 }}>#{o.id}</td>
                  <td style={{ padding: 8 }}>Q-{o.queue_no}</td>
                  <td style={{ padding: 8 }}>{o.status}</td>
                  <td style={{ padding: 8 }}>
                    {Number(o.total).toLocaleString()} {o.currency}
                  </td>
                  <td style={{ padding: 8 }}>{o.created_at ? o.created_at.replace("T", " ").slice(0, 19) : "-"}</td>
                  <td style={{ padding: 8, display: "flex", gap: 6 }}>
                    <button onClick={() => openReceipt(o.id)}>Receipt</button>
                    {canVoid && o.status !== "voided" && (
                      <button onClick={() => handleVoid(o.id)}>Void</button>
                    )}
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: 12, textAlign: "center", color: "#666" }}>
                    No orders found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {selected && (
          <div style={{ border: "1px solid #ccc", borderRadius: 8, padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>Receipt #{selected.id} (Q-{selected.queue_no})</h3>
              <button className="no-print" onClick={() => setSelected(null)}>Close</button>
            </div>
            <div style={{ fontSize: 13, color: "#555", marginTop: 6 }}>
              Status: <strong>{selected.status}</strong> | {selected.created_at?.replace("T", " ").slice(0, 19)}
            </div>
            <hr />
            <ul style={{ paddingLeft: 18, margin: "8px 0" }}>
              {(selected.items || []).map((it) => (
                <li key={it.id} style={{ marginBottom: 4 }}>
                  {it.name} {it.variant_name ? `(${it.variant_name})` : ""} x {it.qty} ={" "}
                  {Number(it.line_total).toLocaleString()} {selected.currency}
                </li>
              ))}
            </ul>
            <hr />
            <div>Subtotal: {Number(selected.subtotal).toLocaleString()} {selected.currency}</div>
            <div>Discount: {Number(selected.discount).toLocaleString()} {selected.currency}</div>
            <div style={{ fontWeight: "bold", fontSize: 16, marginTop: 4 }}>
              Total: {Number(selected.total).toLocaleString()} {selected.currency}
            </div>
            <div style={{ marginTop: 10, fontSize: 13 }}>
              Payments:{" "}
              {(selected.payments || []).map((p) => `${p.method} (${Number(p.amount).toLocaleString()} ${p.currency})`).join(", ") || "-"}
            </div>
            <div className="no-print" style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <button onClick={handlePrint}>Print Receipt</button>
              {canVoid && selected.status !== "voided" && (
                <button onClick={() => handleVoid(selected.id)}>Void Order</button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
