import { useEffect, useState } from "react";
import api from "../api/client";

export default function ReportsPage({ user, onLogout, onSwitchPage }) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadReport(targetDate = date) {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/reports/daily-summary", {
        params: { date: targetDate },
      });
      setSummary(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load daily summary");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReport(date);
  }, []);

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
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          <div style={{ border: "1px solid #ccc", borderRadius: 8, padding: 14 }}>
            <div style={{ fontSize: 12, color: "#555" }}>Date</div>
            <div style={{ fontSize: 20, fontWeight: "bold", marginTop: 4 }}>{summary.date || date}</div>
          </div>

          <div style={{ border: "1px solid #ccc", borderRadius: 8, padding: 14 }}>
            <div style={{ fontSize: 12, color: "#555" }}>Orders</div>
            <div style={{ fontSize: 20, fontWeight: "bold", marginTop: 4 }}>{summary.order_count ?? 0}</div>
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
    </div>
  );
}
