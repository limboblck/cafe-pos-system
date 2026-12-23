import { useEffect, useState } from "react";
import api from "../api/client";

export default function ReportsPage({ user, onLogout, onSwitchPage }) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [summary, setSummary] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadReport(targetDate = date) {
    setLoading(true);
    setError("");
    try {
      const [sumRes, ordersRes] = await Promise.all([
        api.get("/reports/daily-summary", { params: { date: targetDate } }),
        api.get("/orders", { params: { limit: 30 } }),
      ]);
      setSummary(sumRes.data);
      setOrders(ordersRes.data.filter((o) => (o.created_at || "").startsWith(targetDate)));
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load daily summary");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReport(date);
  }, []);

  async function handleVoid(orderId) {
    setError("");
    try {
      await api.post(`/orders/${orderId}/void`);
      loadReport(date);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to void order");
    }
  }

  const currency = summary?.currency || "LAK";
  const gross = Number(summary?.gross_total ?? 0);
  const discount = Number(summary?.discount_total ?? 0);
  const net = summary?.net_total != null ? Number(summary.net_total) : gross - discount;

  return (
    <div style={{ padding: 16, fontFamily: "sans-serif", maxWidth: 980, margin: "0 auto" }}>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: #fff; }
        }
      `}</style>

      <div
        className="no-print"
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}
      >
        <h2 style={{ margin: 0 }}>Daily Sales Report - {user.full_name}</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => onSwitchPage("pos")}>POS</button>
          <button onClick={() => onSwitchPage("barista")}>Barista Queue</button>
          {user.role === "admin" && (
            <button onClick={() => onSwitchPage("menu-admin")}>Menu Admin</button>
          )}
          {user.role === "admin" && (<button onClick={() => onSwitchPage("users")}>Users</button>)}
          <button onClick={() => onSwitchPage("orders")}>Orders</button>
          <button onClick={() => onSwitchPage("shifts")}>Shifts</button>
          <button onClick={() => onSwitchPage("settings")}>Settings</button>
          <button onClick={onLogout}>Logout</button>
        </div>
      </div>

      <div className="no-print" style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 16 }}>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          style={{ padding: 8 }}
        />
        <button onClick={() => loadReport(date)} disabled={loading}>
          {loading ? "Loading..." : "Load Report"}
        </button>
        <button onClick={() => window.print()} disabled={!summary}>
          Print Report
        </button>
      </div>

      {error && <div style={{ color: "crimson", marginBottom: 12 }}>{error}</div>}

      {summary && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 24 }}>
          <div style={{ border: "1px solid #ccc", borderRadius: 8, padding: 14 }}>
            <div style={{ fontSize: 12, color: "#555" }}>Date</div>
            <div style={{ fontSize: 20, fontWeight: "bold", marginTop: 4 }}>{summary.date || date}</div>
          </div>
          <div style={{ border: "1px solid #ccc", borderRadius: 8, padding: 14 }}>
            <div style={{ fontSize: 12, color: "#555" }}>Orders</div>
            <div style={{ fontSize: 20, fontWeight: "bold", marginTop: 4 }}>{summary.order_count ?? 0}</div>
          </div>
          <div style={{ border: "1px solid #ccc", borderRadius: 8, padding: 14 }}>
            <div style={{ fontSize: 12, color: "#555" }}>Voided Orders</div>
            <div style={{ fontSize: 20, fontWeight: "bold", marginTop: 4 }}>{summary.voided_orders ?? 0}</div>
          </div>
          <div style={{ border: "1px solid #ccc", borderRadius: 8, padding: 14 }}>
            <div style={{ fontSize: 12, color: "#555" }}>Gross Total</div>
            <div style={{ fontSize: 20, fontWeight: "bold", marginTop: 4 }}>
              {gross.toLocaleString()} {currency}
            </div>
          </div>
          <div style={{ border: "1px solid #ccc", borderRadius: 8, padding: 14 }}>
            <div style={{ fontSize: 12, color: "#555" }}>Discount Total</div>
            <div style={{ fontSize: 20, fontWeight: "bold", marginTop: 4 }}>
              {discount.toLocaleString()} {currency}
            </div>
          </div>
          <div style={{ border: "1px solid #ccc", borderRadius: 8, padding: 14 }}>
            <div style={{ fontSize: 12, color: "#555" }}>Net Total</div>
            <div style={{ fontSize: 20, fontWeight: "bold", marginTop: 4 }}>
              {net.toLocaleString()} {currency}
            </div>
          </div>
        </div>
      )}

      <h3 className="no-print">Orders of {date}</h3>
      <table className="no-print" style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ borderBottom: "2px solid #ccc", textAlign: "left" }}>
            <th style={{ padding: 8 }}>Queue</th>
            <th style={{ padding: 8 }}>Status</th>
            <th style={{ padding: 8 }}>Total</th>
            <th style={{ padding: 8 }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} style={{ borderBottom: "1px solid #eee" }}>
              <td style={{ padding: 8 }}>#{o.queue_no}</td>
              <td style={{ padding: 8 }}>{o.status}</td>
              <td style={{ padding: 8 }}>{Number(o.total).toLocaleString()} {o.currency}</td>
              <td style={{ padding: 8 }}>
                {o.status !== "voided" ? (
                  <button onClick={() => handleVoid(o.id)}>Void</button>
                ) : (
                  <span>Voided</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
