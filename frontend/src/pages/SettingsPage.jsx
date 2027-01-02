import { useEffect, useMemo, useState } from "react";
import api from "../api/client";

const DEFAULTS = {
  shopName: "Cafe POS",
  receiptHeader: "Welcome to Cafe POS",
  receiptFooter: "Thank you for your visit",
  rateThb: "650",
  rateUsd: "21500",
  sweetness: "0%,25%,50%,75%,100%,120%",
  toppings: "Shot,Pearl,Jelly,Oat Milk",
};

function parseCsvList(raw) {
  return String(raw || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function SettingsPage({ user, onLogout, onSwitchPage }) {
  const [shopName, setShopName] = useState(DEFAULTS.shopName);
  const [receiptHeader, setReceiptHeader] = useState(DEFAULTS.receiptHeader);
  const [receiptFooter, setReceiptFooter] = useState(DEFAULTS.receiptFooter);
  const [rateThb, setRateThb] = useState(DEFAULTS.rateThb);
  const [rateUsd, setRateUsd] = useState(DEFAULTS.rateUsd);
  const [sweetness, setSweetness] = useState(DEFAULTS.sweetness);
  const [toppings, setToppings] = useState(DEFAULTS.toppings);

  const [snapshot, setSnapshot] = useState(DEFAULTS);
  const [lastUpdated, setLastUpdated] = useState("Not synced yet");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const role = String(user?.role || "").toLowerCase();
  const isAdmin = role === "admin";

  const sweetnessChips = useMemo(() => parseCsvList(sweetness), [sweetness]);
  const toppingChips = useMemo(() => parseCsvList(toppings), [toppings]);

  function applyValues(next) {
    setShopName(next.shopName);
    setReceiptHeader(next.receiptHeader);
    setReceiptFooter(next.receiptFooter);
    setRateThb(next.rateThb);
    setRateUsd(next.rateUsd);
    setSweetness(next.sweetness);
    setToppings(next.toppings);
  }

  async function loadSettings() {
    setError("");
    setLoading(true);
    try {
      const { data } = await api.get("/settings");
      const loaded = {
        shopName: data.shop_name || DEFAULTS.shopName,
        receiptHeader: data.receipt_header ?? "",
        receiptFooter: data.receipt_footer ?? "",
        rateThb: String(data.rates?.THB_TO_LAK ?? DEFAULTS.rateThb),
        rateUsd: String(data.rates?.USD_TO_LAK ?? DEFAULTS.rateUsd),
        sweetness: data.sweetness_options_raw ?? "",
        toppings: data.topping_options_raw ?? "",
      };
      setSnapshot(loaded);
      applyValues(loaded);
      setLastUpdated("Just now");
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load settings");
    } finally {
      setLoading(false);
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
      setMessage("Settings saved successfully.");
      await loadSettings();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setError("");
    setMessage("");
    applyValues(snapshot);
  }

  function handleResetDefaults() {
    if (!isAdmin) return;
    setError("");
    setMessage("Defaults loaded into form. Click Save Settings to apply.");
    applyValues(DEFAULTS);
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 text-[#2d1e14]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e3d7c8] bg-[#fbf7f2] text-sm text-[#5c3a21]">
              ⚙
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[#24170f]">
              Settings
            </h1>
          </div>
          <p className="mt-1 text-sm text-[#7a6656]">
            Configure shop preferences, currency exchange rates, receipt templates, and customization options.
          </p>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5 text-xs text-[#7a6656]">
            <button
              type="button"
              onClick={() => onSwitchPage?.("reports")}
              className="hover:text-[#2d1e14] hover:underline"
            >
              Management
            </button>
            <span>/</span>
            <span className="font-medium text-[#2d1e14]">Settings</span>
          </div>
          <div className="inline-flex items-center gap-2 rounded-lg border border-[#e3d7c8] bg-[#fbf7f2] px-3 py-1 text-xs text-[#5c3a21]">
            <span>Last updated: {lastUpdated}</span>
            {user?.full_name || user?.username ? (
              <span className="text-[#8a7360]">
                • {user?.full_name || user?.username}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {!isAdmin && (
        <div className="rounded-xl border border-[#e6d8c5] bg-[#fbf6ee] px-4 py-3 text-sm text-[#6b5340]">
          Read-only view — admin role is required to update settings.
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        <section className="rounded-2xl border border-[#e6ddd2] bg-[#fffdf9] p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#2d1e14]">
            <span>🏪</span>
            <h2>Shop &amp; Currency Settings</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#4a3525]">Shop Name</span>
              <input
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                disabled={!isAdmin || loading}
                required
                className="w-full rounded-xl border border-[#dfd3c3] bg-white px-3.5 py-2.5 text-sm text-[#2d1e14] outline-none transition focus:border-[#5c3a21] disabled:bg-[#f6f1ea] disabled:text-[#8a7360]"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#4a3525]">THB to LAK Rate</span>
                <span className="rounded-md bg-[#f5efe6] px-2 py-0.5 text-[11px] text-[#6d5644]">
                  ₭ LAK per ฿ THB
                </span>
              </div>
              <input
                type="number"
                step="any"
                value={rateThb}
                onChange={(e) => setRateThb(e.target.value)}
                disabled={!isAdmin || loading}
                required
                className="w-full rounded-xl border border-[#dfd3c3] bg-white px-3.5 py-2.5 text-sm text-[#2d1e14] outline-none transition focus:border-[#5c3a21] disabled:bg-[#f6f1ea] disabled:text-[#8a7360]"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#4a3525]">USD to LAK Rate</span>
                <span className="rounded-md bg-[#f5efe6] px-2 py-0.5 text-[11px] text-[#6d5644]">
                  ₭ LAK per $ USD
                </span>
              </div>
              <input
                type="number"
                step="any"
                value={rateUsd}
                onChange={(e) => setRateUsd(e.target.value)}
                disabled={!isAdmin || loading}
                required
                className="w-full rounded-xl border border-[#dfd3c3] bg-white px-3.5 py-2.5 text-sm text-[#2d1e14] outline-none transition focus:border-[#5c3a21] disabled:bg-[#f6f1ea] disabled:text-[#8a7360]"
              />
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-[#e6ddd2] bg-[#fffdf9] p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#2d1e14]">
            <span>🧾</span>
            <h2>Receipt Printer Settings (80mm Thermal)</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#4a3525]">Receipt Header</span>
              <input
                value={receiptHeader}
                onChange={(e) => setReceiptHeader(e.target.value)}
                disabled={!isAdmin || loading}
                className="w-full rounded-xl border border-[#dfd3c3] bg-white px-3.5 py-2.5 text-sm text-[#2d1e14] outline-none transition focus:border-[#5c3a21] disabled:bg-[#f6f1ea] disabled:text-[#8a7360]"
              />
              <span className="block text-[11px] text-[#8a7360]">
                Store address, phone, tax ID
              </span>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#4a3525]">Receipt Footer</span>
              <input
                value={receiptFooter}
                onChange={(e) => setReceiptFooter(e.target.value)}
                disabled={!isAdmin || loading}
                className="w-full rounded-xl border border-[#dfd3c3] bg-white px-3.5 py-2.5 text-sm text-[#2d1e14] outline-none transition focus:border-[#5c3a21] disabled:bg-[#f6f1ea] disabled:text-[#8a7360]"
              />
              <span className="block text-[11px] text-[#8a7360]">
                Promo text, social handles, or message
              </span>
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-[#e6ddd2] bg-[#fffdf9] p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#2d1e14]">
            <span>🏷️</span>
            <h2>Menu Customization &amp; Options</h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#4a3525]">
                  Sweetness Options (comma-separated)
                </span>
                <input
                  value={sweetness}
                  onChange={(e) => setSweetness(e.target.value)}
                  disabled={!isAdmin || loading}
                  className="w-full rounded-xl border border-[#dfd3c3] bg-white px-3.5 py-2.5 text-sm text-[#2d1e14] outline-none transition focus:border-[#5c3a21] disabled:bg-[#f6f1ea] disabled:text-[#8a7360]"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {sweetnessChips.map((chip) => (
                  <span
                    key={chip}
                    className="rounded-lg border border-[#e3d7c8] bg-[#fbf7f2] px-2.5 py-1 text-xs text-[#5c3a21]"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#4a3525]">
                  Topping Options (comma-separated)
                </span>
                <input
                  value={toppings}
                  onChange={(e) => setToppings(e.target.value)}
                  disabled={!isAdmin || loading}
                  className="w-full rounded-xl border border-[#dfd3c3] bg-white px-3.5 py-2.5 text-sm text-[#2d1e14] outline-none transition focus:border-[#5c3a21] disabled:bg-[#f6f1ea] disabled:text-[#8a7360]"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {toppingChips.map((chip) => (
                  <span
                    key={chip}
                    className="rounded-lg border border-[#e3d7c8] bg-[#fbf7f2] px-2.5 py-1 text-xs text-[#5c3a21]"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <button
            type="submit"
            disabled={!isAdmin || saving || loading}
            className="rounded-xl bg-[#5c3a21] px-4 py-2 text-sm font-medium text-[#fffaf4] transition hover:bg-[#472c18] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={saving || loading}
            className="rounded-xl border border-[#dfd3c3] bg-white px-4 py-2 text-sm font-medium text-[#4a3525] transition hover:bg-[#f5efe6] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={!isAdmin || saving || loading}
            className="rounded-xl border border-[#dfd3c3] bg-[#fbf7f2] px-4 py-2 text-sm font-medium text-[#5c3a21] transition hover:bg-[#f0e6d8] disabled:opacity-50"
          >
            Reset Defaults
          </button>
        </div>
      </form>
    </div>
  );
}
