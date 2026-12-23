import { useEffect, useState } from "react";
import api from "../api/client";
import ModifierModal from "../components/ModifierModal";

export default function POSPage({ user, onLogout, onSwitchPage }) {
  const [categories, setCategories] = useState([]);
  const [menu, setMenu] = useState([]);
  const [selectedCat, setSelectedCat] = useState(null);
  const [pendingSelection, setPendingSelection] = useState(null);
  const [cart, setCart] = useState([]);
  const [currency, setCurrency] = useState("LAK");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [cashReceived, setCashReceived] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [lastOrder, setLastOrder] = useState(null);

  useEffect(() => {
    async function load() {
      const [catsRes, menuRes] = await Promise.all([
        api.get("/categories"),
        api.get("/menu", { params: { available: true } }),
      ]);
      setCategories(catsRes.data);
      setMenu(menuRes.data);
    }
    load();
  }, []);

  const visibleMenu = selectedCat
    ? menu.filter((m) => m.category_id === selectedCat)
    : menu;

  function openModifier(item, variant = null) {
    setPendingSelection({ item, variant });
  }

  function addConfiguredLine(line) {
    setCart((prev) => [...prev, { ...line, key: `${line.menu_item_id}-${Date.now()}` }]);
  }

  function updateQty(key, delta) {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  }

  const subtotal = cart.reduce((sum, line) => sum + line.unitPrice * line.qty, 0);
  const receivedNum = Number(cashReceived || 0);
  const change = paymentMethod === "cash" && receivedNum > subtotal ? receivedNum - subtotal : 0;

  async function checkout() {
    if (!cart.length) return;
    setError("");
    setMessage("");
    const amount = paymentMethod === "transfer" ? subtotal : Number(cashReceived || subtotal);
    try {
      const payload = {
        currency,
        discount: 0,
        items: cart.map((c) => ({
          menu_item_id: c.menu_item_id,
          variant_id: c.variant_id,
          modifiers_json: c.modifiers_json,
          qty: c.qty,
          note: c.note || null,
        })),
        payments: [{ method: paymentMethod, currency, amount_received: amount }],
      };
      const { data } = await api.post("/orders", payload);
      setLastOrder(data);
      setCart([]);
      setCashReceived("");
      setMessage(`Order #${data.queue_no} created (${Number(data.total).toLocaleString()} ${data.currency})`);
    } catch (err) {
      setError(err.response?.data?.detail || "Checkout failed");
    }
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16, padding: 16, fontFamily: "sans-serif" }}>
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Cafe POS - {user.full_name}</h2>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => onSwitchPage("barista")}>Barista Queue</button>
            {user.role === "admin" && (<button onClick={() => onSwitchPage("menu-admin")}>Menu Admin</button>)}
            {user.role === "admin" && (<button onClick={() => onSwitchPage("reports")}>Reports</button>)}
          {user.role === "admin" && (<button onClick={() => onSwitchPage("users")}>Users</button>)}
          <button onClick={() => onSwitchPage("orders")}>Orders</button>
          <button onClick={() => onSwitchPage("shifts")}>Shifts</button>
          <button onClick={() => onSwitchPage("settings")}>Settings</button>
          <button onClick={onLogout}>Logout</button>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          <button onClick={() => setSelectedCat(null)}>All</button>
          {categories.map((c) => (
            <button key={c.id} onClick={() => setSelectedCat(c.id)}>
              {c.name}
            </button>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 10 }}>
          {visibleMenu.map((item) => (
            <div key={item.id} style={{ border: "1px solid #ccc", borderRadius: 8, padding: 12 }}>
              <strong>{item.name}</strong>
              <div style={{ marginTop: 4 }}>Base: {Number(item.base_price).toLocaleString()} LAK</div>
              <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
                {item.variants?.length ? (
                  item.variants.map((v) => (
                    <button key={v.id} onClick={() => openModifier(item, v)}>
                      {v.name} (+{Number(v.price_delta).toLocaleString()})
                    </button>
                  ))
                ) : (
                  <button onClick={() => openModifier(item, null)}>Add</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: 14 }}>
        <h3 style={{ marginTop: 0 }}>Cart</h3>
        {cart.map((c) => (
          <div key={c.key} style={{ borderBottom: "1px solid #eee", paddingBottom: 8, marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <strong>{c.name} ({c.variantName})</strong>
              <span>{(c.unitPrice * c.qty).toLocaleString()}</span>
            </div>
            <div style={{ fontSize: 12, color: "#555" }}>
              Sweetness: {c.sweetness}%
              {c.toppings?.length ? ` | +${c.toppings.map((t) => t.name).join(", ")}` : ""}
              {c.note ? ` | Note: ${c.note}` : ""}
            </div>
            <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
              <button onClick={() => updateQty(c.key, -1)}>-</button>
              <span>{c.qty}</span>
              <button onClick={() => updateQty(c.key, 1)}>+</button>
            </div>
          </div>
        ))}
        <hr />
        <div><strong>Subtotal: {subtotal.toLocaleString()} {currency}</strong></div>
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
            <option value="LAK">LAK</option>
            <option value="THB">THB</option>
            <option value="USD">USD</option>
          </select>
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            <option value="cash">Cash</option>
            <option value="transfer">Transfer (QR)</option>
          </select>
          {paymentMethod === "cash" && (
            <input
              type="number"
              placeholder="Cash received"
              value={cashReceived}
              onChange={(e) => setCashReceived(e.target.value)}
              style={{ width: 130 }}
            />
          )}
        </div>
        {paymentMethod === "cash" && (
          <div style={{ marginTop: 6, fontSize: 14 }}>Change: {change.toLocaleString()} {currency}</div>
        )}
        <button onClick={checkout} disabled={!cart.length} style={{ marginTop: 12, width: "100%", padding: 10 }}>
          Checkout
        </button>
        {message && <div style={{ marginTop: 10, color: "green" }}>{message}</div>}
        {error && <div style={{ marginTop: 10, color: "crimson" }}>{error}</div>}
        {lastOrder && (
          <div style={{ marginTop: 12, padding: 10, background: "#f7f7f7", borderRadius: 6, fontSize: 13 }}>
            <div><strong>Last Receipt - Queue #{lastOrder.queue_no}</strong></div>
            <div>Status: {lastOrder.status}</div>
            <div>Total: {Number(lastOrder.total).toLocaleString()} {lastOrder.currency}</div>
            <button onClick={() => window.print()} style={{ marginTop: 6 }}>Print Receipt</button>
          </div>
        )}
      </div>

      <ModifierModal
        item={pendingSelection?.item || null}
        variant={pendingSelection?.variant || null}
        onClose={() => setPendingSelection(null)}
        onConfirm={addConfiguredLine}
      />
    </div>
  );
}
