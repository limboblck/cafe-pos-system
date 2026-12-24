import { useEffect, useState } from "react";
import api from "../api/client";

const NEXT_STATUS = {
  pending: "preparing",
  preparing: "ready",
  ready: "completed",
};

export default function BaristaPage({ user, onLogout, onSwitchPage }) {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadQueue() {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/kitchen/queue");
      setQueue(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load queue");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQueue();
    const timer = setInterval(loadQueue, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.hostname || "localhost";
    const wsUrl = `${proto}//${host}:8010/ws/barista`;
    let ws;
    let alive = true;
    try {
      ws = new WebSocket(wsUrl);
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.event === "queue_updated" && typeof loadQueue === "function") {
            loadQueue();
          }
        } catch {}
      };
      ws.onclose = () => {
        if (!alive) return;
      };
    } catch {}
    const timer = setInterval(() => {
      if (typeof loadQueue === "function") loadQueue();
    }, 8000);
    return () => {
      alive = false;
      clearInterval(timer);
      if (ws && ws.readyState <= 1) ws.close();
    };
  }, []);


  async function advanceStatus(order) {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    try {
      await api.patch(`/kitchen/orders/${order.id}/status`, { status: next });
      loadQueue();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to update status");
    }
  }

  return (
    <div style={{ padding: 16, fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Barista Queue - {user.full_name}</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => onSwitchPage("pos")}>POS</button>
          {user.role === "admin" && (
            <button onClick={() => onSwitchPage("menu-admin")}>Menu Admin</button>
          )}
          <button onClick={loadQueue} disabled={loading}>Refresh</button>
          {user.role === "admin" && (<button onClick={() => onSwitchPage("reports")}>Reports</button>)}
          {user.role === "admin" && (<button onClick={() => onSwitchPage("users")}>Users</button>)}
          <button onClick={() => onSwitchPage("orders")}>Orders</button>
          <button onClick={() => onSwitchPage("shifts")}>Shifts</button>
          <button onClick={() => onSwitchPage("settings")}>Settings</button>
          <button onClick={onLogout}>Logout</button>
        </div>
      </div>

      {error && <div style={{ color: "crimson", marginBottom: 12 }}>{error}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12 }}>
        {queue.map((order) => (
          <div key={order.id} style={{ border: "1px solid #ccc", borderRadius: 8, padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <strong>Queue #{order.queue_no}</strong>
              <span>{order.status}</span>
            </div>
            <ul style={{ paddingLeft: 18, margin: "0 0 12px 0" }}>
              {order.items.map((it) => (
                <li key={it.id}>
                  {it.item_name_snapshot} ({it.variant_name_snapshot || "Standard"}) x{it.qty}
                  {it.note ? ` - ${it.note}` : ""}
                </li>
              ))}
            </ul>
            {NEXT_STATUS[order.status] && (
              <button onClick={() => advanceStatus(order)} style={{ width: "100%", padding: 8 }}>
                Mark as {NEXT_STATUS[order.status]}
              </button>
            )}
          </div>
        ))}
        {!queue.length && !loading && <div>No active orders in queue.</div>}
      </div>
    </div>
  );
}
