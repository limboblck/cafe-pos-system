import { useEffect, useMemo, useState } from "react";
import api from "../api/client";
import AppShell from "../components/AppShell";

const DEFAULT_RATES = { LAK: 1, THB: 650, USD: 21500 };

function formatMoney(amount, currency) {
  const n = Number(amount || 0);
  if (currency === "USD") return `${n.toFixed(2)} USD`;
  if (currency === "THB") return `${n.toLocaleString()} THB`;
  return `${Math.round(n).toLocaleString()} LAK`;
}

export default function POSPage({ user, onLogout, onSwitchPage }) {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [activeCat, setActiveCat] = useState("all");
  const [cart, setCart] = useState([]);
  const [currency, setCurrency] = useState("LAK");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [cashReceived, setCashReceived] = useState("");
  const [rates, setRates] = useState(DEFAULT_RATES);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadPOSData() {
    setErrorMsg("");
    try {
      const [menuRes, settingsRes] = await Promise.allSettled([
        api.get("/menu"),
        api.get("/settings"),
      ]);
      if (menuRes.status === "fulfilled") {
        const data = menuRes.value.data;
        if (Array.isArray(data)) {
          setItems(data);
          const cats = [...new Set(data.map((m) => m.category).filter(Boolean))];
          setCategories(cats);
        } else {
          setCategories(data.categories || []);
          setItems(data.items || data.menu || []);
        }
      }
      if (settingsRes.status === "fulfilled") {
        const r = settingsRes.value.data?.rates || {};
        setRates({
          LAK: 1,
          THB: Number(r.THB_TO_LAK) || DEFAULT_RATES.THB,
          USD: Number(r.USD_TO_LAK) || DEFAULT_RATES.USD,
        });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || "Failed to load menu");
    }
  }

  useEffect(() => {
    loadPOSData();
  }, []);

  const filteredItems = useMemo(() => {
    if (activeCat === "all") return items;
    return items.filter((it) => (it.category || "").toLowerCase() === activeCat.toLowerCase());
  }, [items, activeCat]);

  function addToCart(item, variant = null) {
    const baseLak = Number(item.base_price_lak ?? item.base_price ?? item.price_lak ?? item.price ?? item.amount ?? 0);
    const extraLak = Number(variant?.price_delta_lak ?? variant?.price_delta ?? variant?.extra_lak ?? variant?.price ?? 0);
    const unitLak = baseLak + extraLak;
    const key = `${item.id}:${variant?.id ?? variant?.name ?? "base"}`;
    const label = variant ? `${item.name} (${variant.name})` : item.name;

    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) => (c.key === key ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { key, item_id: item.id, name: label, unit_lak: unitLak, qty: 1 }];
    });
  }

  function updateQty(key, delta) {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  }

  const subtotalLak = useMemo(
    () => cart.reduce((sum, c) => sum + c.unit_lak * c.qty, 0),
    [cart]
  );

  const subtotalInCurrency = useMemo(() => {
    if (currency === "USD") return subtotalLak / rates.USD;
    if (currency === "THB") return subtotalLak / rates.THB;
    return subtotalLak;
  }, [subtotalLak, currency, rates]);

  const receivedNum = Number(cashReceived || 0);
  const changeAmt =
    paymentMethod === "Cash" ? Math.max(0, receivedNum - subtotalInCurrency) : 0;

  const canCheckout =
    cart.length > 0 &&
    !submitting &&
    (paymentMethod !== "Cash" || receivedNum >= subtotalInCurrency);

  async function handleCheckout() {
    if (!canCheckout) return;
    setSubmitting(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      await api.post("/orders", {
        currency,
        payment_method: paymentMethod.toLowerCase(),
        cash_received: paymentMethod === "Cash" ? receivedNum : subtotalInCurrency,
        items: cart.map((c) => ({
          menu_item_id: c.item_id,
          quantity: c.qty,
          unit_price_lak: c.unit_lak,
        })),
      });
      setCart([]);
      setCashReceived("");
      setStatusMsg("Order created and sent to Barista Queue");
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || "Checkout failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      title="Cafe POS"
      user={user}
      activePage="pos"
      onSwitchPage={onSwitchPage}
      onLogout={onLogout}
    >
      {statusMsg && <div className="cafe-alert-ok">{statusMsg}</div>}
      {errorMsg && <div className="cafe-alert-err">{errorMsg}</div>}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.7fr) minmax(320px, 1fr)",
          gap: 18,
          alignItems: "start",
        }}
      >
        <section>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
            <button
              type="button"
              onClick={() => setActiveCat("all")}
              className={`cafe-btn ${activeCat === "all" ? "cafe-btn-active" : ""}`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className={`cafe-btn ${activeCat === cat ? "cafe-btn-active" : ""}`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="cafe-grid-auto" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" }}>
            {filteredItems.map((item) => {
              const baseLak = Number(item.base_price_lak ?? item.base_price ?? item.price_lak ?? item.price ?? item.amount ?? 0);
              const variants = item.variants || [];
              return (
                <div key={item.id} className="cafe-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{item.name}</div>
                    <div style={{ color: "var(--muted)", fontSize: 13, marginTop: 2 }}>
                      Base: {formatMoney(baseLak, "LAK")}
                    </div>
                  </div>

                  {variants.length > 0 ? (
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {variants.map((v, idx) => {
                        const extra = Number(v.price_delta_lak ?? v.price_delta ?? v.extra_lak ?? v.price ?? 0);
                        const sign = extra >= 0 ? "+" : "";
                        return (
                          <button
                            key={v.id ?? `${v.name}-${idx}`}
                            type="button"
                            className="cafe-btn"
                            onClick={() => addToCart(item, v)}
                          >
                            {v.name} ({sign}{extra.toLocaleString()})
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="cafe-btn cafe-btn-primary"
                      onClick={() => addToCart(item, null)}
                    >
                      Add to Cart
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <aside className="cafe-card" style={{ position: "sticky", top: 82 }}>
          <h3 style={{ margin: "0 0 12px" }}>Cart</h3>

          {cart.length === 0 ? (
            <div style={{ color: "var(--muted)", fontSize: 14, padding: "12px 0" }}>
              No items in cart
            </div>
          ) : (
            <div style={{ display: "grid", gap: 8, marginBottom: 14 }}>
              {cart.map((c) => (
                <div
                  key={c.key}
                  className="cafe-card-subtle"
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{c.name}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)" }}>
                      {formatMoney(c.unit_lak * c.qty, "LAK")}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <button type="button" className="cafe-btn" onClick={() => updateQty(c.key, -1)}>-</button>
                    <span style={{ minWidth: 20, textAlign: "center", fontWeight: 700 }}>{c.qty}</span>
                    <button type="button" className="cafe-btn" onClick={() => updateQty(c.key, 1)}>+</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ borderTop: "1px solid var(--line)", paddingTop: 12, marginBottom: 12 }}>
            <div style={{ fontSize: 18, fontWeight: 700 }}>
              Subtotal: {formatMoney(subtotalInCurrency, currency)}
            </div>
            {currency !== "LAK" && (
              <div style={{ fontSize: 12, color: "var(--muted)" }}>
                ≈ {formatMoney(subtotalLak, "LAK")}
              </div>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "92px 110px minmax(0, 1fr)", gap: 8, marginBottom: 10 }}>
            <select className="cafe-select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              <option value="LAK">LAK</option>
              <option value="THB">THB</option>
              <option value="USD">USD</option>
            </select>
            <select className="cafe-select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option value="Cash">Cash</option>
              <option value="Transfer">Transfer</option>
              <option value="Card">Card</option>
            </select>
            <input
              className="cafe-input"
              type="number"
              step="any"
              placeholder="Cash received"
              value={cashReceived}
              onChange={(e) => setCashReceived(e.target.value)}
              disabled={paymentMethod !== "Cash"}
            />
          </div>

          <div style={{ fontSize: 14, color: "var(--muted)", marginBottom: 14 }}>
            Change: {formatMoney(changeAmt, currency)}
          </div>

          <button
            type="button"
            disabled={!canCheckout}
            onClick={handleCheckout}
            className="cafe-btn cafe-btn-primary"
            style={{ width: "100%", padding: "12px 14px" }}
          >
            {submitting ? "Processing..." : "Checkout"}
          </button>
        </aside>
      </div>
    </AppShell>
  );
}
