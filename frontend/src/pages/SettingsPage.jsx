import { useEffect, useState } from "react";
import api from "../api/client";

export default function SettingsPage({ user, onLogout, onSwitchPage }) {
  const [shopName, setShopName] = useState("Cafe POS");
  const [receiptHeader, setReceiptHeader] = useState("");
  const [receiptFooter, setReceiptFooter] = useState("");
  const [rateThb, setRateThb] = useState("650");
  const [rateUsd, setRateUsd] = useState("21500");
  const [sweetness, setSweetness] = useState("0%,25%,50%,75%,100%,120%");
  const [toppings, setToppings] = useState("Shot,Pearl,Jelly,Oat Milk");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === "admin";

  async function loadSettings() {
    setError("");
    try {
      const { data } = await api.get("/settings");
      setShopName(data.shop_name || "Cafe POS");
      setReceiptHeader(data.receipt_header || "");
      setReceiptFooter(data.receipt_footer || "");
      setRateThb(String(data.rates?.THB_TO_LAK ?? 650));
      setRateUsd(String(data.rates?.USD_TO_LAK ?? 21500));
      setSweetness(data.sweetness_options_raw || "");
      setToppings(data.topping_options_raw || "");
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load settings");
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    if (!isAdmin) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await api.put("/settings", {
        shop_name: shopName.trim(),
        receipt_header: receiptHeader.trim(),
        receipt_footer: receiptFooter.trim(),
        rate_thb_to_lak: Number(rateThb),
        rate_usd_to_lak: Number(rateUsd),
        sweetness_options: sweetness.trim(),
        topping_options: toppings.trim(),
      });
      setMessage("Settings saved");
      await loadSettings();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ padding: 16, fontFamily: "sans-serif", maxWidth: 980, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Settings - {user.full_name}</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button onClick={() => onSwitchPage("pos")}>POS</button>
          <button onClick={() => onSwitchPage("barista")}>Barista Queue</button>
          <button onClick={() => onSwitchPage("menu-admin")}>Menu Admin</button>
          <button onClick={() => onSwitchPage("orders")}>Orders</button>
          <button onClick={() => onSwitchPage("shifts")}>Shifts</button>
          <button onClick={() => onSwitchPage("reports")}>Reports</button>
          {isAdmin && <button onClick={() => onSwitchPage("users")}>Users</button>}
          <button onClick={onLogout}>Logout</button>
        </div>
      </div>

      {message && <div style={{ color: "green", marginBottom: 10 }}>{message}</div>}
      {error && <div style={{ color: "crimson", marginBottom: 10 }}>{error}</div>}
      {!isAdmin && (
        <div style={{ color: "#666", marginBottom: 12 }}>
          Read-only view (admin role required to update settings).
        </div>
      )}

      <form onSubmit={handleSave} style={{ border: "1px solid #ccc", borderRadius: 8, padding: 16, display: "grid", gap: 12 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          <label>
            Shop Name
            <input
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              disabled={!isAdmin}
              required
              style={{ width: "100%", padding: 8 }}
            />
          </label>
          <label>
            THB to LAK Rate
            <input
              type="number"
              step="any"
              value={rateThb}
              onChange={(e) => setRateThb(e.target.value)}
              disabled={!isAdmin}
              required
              style={{ width: "100%", padding: 8 }}
            />
          </label>
          <label>
            USD to LAK Rate
            <input
              type="number"
              step="any"
              value={rateUsd}
              onChange={(e) => setRateUsd(e.target.value)}
              disabled={!isAdmin}
              required
              style={{ width: "100%", padding: 8 }}
            />
          </label>
        </div>

        <label>
          Receipt Header (80mm)
          <input
            value={receiptHeader}
            onChange={(e) => setReceiptHeader(e.target.value)}
            disabled={!isAdmin}
            style={{ width: "100%", padding: 8 }}
          />
        </label>

        <label>
          Receipt Footer (80mm)
          <input
            value={receiptFooter}
            onChange={(e) => setReceiptFooter(e.target.value)}
            disabled={!isAdmin}
            style={{ width: "100%", padding: 8 }}
          />
        </label>

        <label>
          Sweetness Options (comma-separated)
          <input
            value={sweetness}
            onChange={(e) => setSweetness(e.target.value)}
            disabled={!isAdmin}
            style={{ width: "100%", padding: 8 }}
          />
        </label>

        <label>
          Topping Options (comma-separated)
          <input
            value={toppings}
            onChange={(e) => setToppings(e.target.value)}
            disabled={!isAdmin}
            style={{ width: "100%", padding: 8 }}
          />
        </label>

        <div>
          <button type="submit" disabled={!isAdmin || saving}>
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
