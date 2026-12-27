import { useEffect, useMemo, useState } from "react";
import api from "../api/client";
import MenuGrid from "../components/pos/MenuGrid";
import ReceiptPanel from "../components/pos/ReceiptPanel";
import ReceiptModal from "../components/pos/ReceiptModal";
import { formatLak, getItemUnitPriceLak, getUsdRate } from "../lib/money";

function formatApiError(err, fallback) {
  const detail = err?.response?.data?.detail ?? err?.response?.data;
  if (!detail) return fallback;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d) => (typeof d === "string" ? d : d?.msg || JSON.stringify(d)))
      .join(" | ");
  }
  return detail?.msg || JSON.stringify(detail);
}

export default function POSPage() {
  const [menu, setMenu] = useState([]);
  const [settings, setSettings] = useState({});
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedVariants, setSelectedVariants] = useState({});
  const [cart, setCart] = useState([]);
  const [orderType, setOrderType] = useState("dine_in");
  const [customerName, setCustomerName] = useState("");
  const [tableCode, setTableCode] = useState("B12 - Indoor");
  const [currency, setCurrency] = useState("LAK");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [cashReceived, setCashReceived] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [lastReceipt, setLastReceipt] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([api.get("/menu"), api.get("/settings")])
      .then(([menuRes, setRes]) => {
        if (!active) return;
        const items = Array.isArray(menuRes.data) ? menuRes.data : [];
        setMenu(items);
        setSettings(setRes.data || {});
        const defaults = {};
        for (const item of items) {
          if (Array.isArray(item.variants) && item.variants.length > 0) {
            defaults[item.id] = item.variants[0].id;
          }
        }
        setSelectedVariants(defaults);
      })
      .catch(() => active && setError("Failed to load menu or settings"));
    return () => {
      active = false;
    };
  }, []);

  const categoryCards = useMemo(() => {
    const counts = {};
    for (const item of menu) {
      const cat = item.category || "Drink";
      counts[cat] = (counts[cat] || 0) + 1;
    }
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [menu]);

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu.filter((item) => {
      const catOk = category === "All" || (item.category || "Drink") === category;
      const qOk = !q || item.name?.toLowerCase().includes(q) || item.category?.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [menu, category, search]);

  function addToCart(item) {
    setNotice("");
    setError("");
    const variants = Array.isArray(item.variants) ? item.variants : [];
    const variant = variants.find((v) => v.id === selectedVariants[item.id]) || variants[0] || null;
    const unitLak = getItemUnitPriceLak(item, variant);
    const key = `${item.id}:${variant?.id ?? "base"}`;

    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) return prev.map((c) => (c.key === key ? { ...c, qty: c.qty + 1 } : c));
      return [
        ...prev,
        {
          key,
          item_id: item.id,
          variant_id: variant?.id ?? null,
          name: item.name,
          variant_name: variant?.name ?? null,
          qty: 1,
          unit_lak: unitLak,
        },
      ];
    });
  }

  function updateQty(key, delta) {
    setCart((prev) =>
      prev.map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c)).filter((c) => c.qty > 0)
    );
  }

  const subtotalLak = useMemo(() => cart.reduce((sum, c) => sum + c.unit_lak * c.qty, 0), [cart]);
  const usdRate = getUsdRate(settings);
  const displayTotal =
    currency === "USD" && usdRate > 0 ? `$${(subtotalLak / usdRate).toFixed(2)}` : formatLak(subtotalLak);
  const changeLak = Math.max(0, Number(cashReceived || 0) - subtotalLak);

  async function handleCheckout() {
    if (cart.length === 0) return;
    setSubmitting(true);
    setNotice("");
    setError("");
    try {
      const methodMap = { cash: "cash", qr: "transfer", card: "transfer", transfer: "transfer", split: "split" };
      const apiMethod = methodMap[paymentMethod] || "cash";
      const amountVal = currency === "USD" && usdRate > 0 ? Number((subtotalLak / usdRate).toFixed(2)) : subtotalLak;
      const receivedVal = apiMethod === "cash" && Number(cashReceived || 0) > 0 ? Number(cashReceived) : amountVal;

      const { data } = await api.post("/orders", {
        currency,
        order_type: orderType,
        customer_name: customerName.trim() || null,
        table_code: orderType === "dine_in" ? tableCode : null,
        items: cart.map((c) => ({ menu_item_id: c.item_id, variant_id: c.variant_id, qty: c.qty, unit_price: c.unit_lak })),
        payments: [{ method: apiMethod, currency, amount_received: receivedVal }],
      });

      setLastReceipt({
        id: data?.id ?? data?.order_number ?? "NEW",
        orderType,
        tableCode: orderType === "dine_in" ? tableCode : null,
        customerName: customerName.trim() || "Walk-in",
        currency,
        paymentMethod: apiMethod,
        totalDisplay: displayTotal,
        cashReceived: receivedVal,
        changeLak,
        items: cart,
        createdAt: new Date().toLocaleString(),
      });
      setCart([]);
      setCashReceived("");
      setNotice(`Order #${data?.id ?? data?.order_number ?? "created"} sent to Barista Queue`);
    } catch (err) {
      setError(formatApiError(err, "Checkout failed"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
      <MenuGrid
        menu={menu}
        filteredMenu={filteredMenu}
        categoryCards={categoryCards}
        category={category}
        onSelectCategory={setCategory}
        search={search}
        onSearchChange={setSearch}
        selectedVariants={selectedVariants}
        onSelectVariant={(itemId, variantId) =>
          setSelectedVariants((prev) => ({ ...prev, [itemId]: variantId }))
        }
        onAddToCart={addToCart}
        notice={notice}
        error={error}
      />
      <ReceiptPanel
        cart={cart}
        onClearCart={() => setCart([])}
        onUpdateQty={updateQty}
        orderType={orderType}
        onOrderTypeChange={setOrderType}
        customerName={customerName}
        onCustomerNameChange={setCustomerName}
        tableCode={tableCode}
        onTableCodeChange={setTableCode}
        subtotalLak={subtotalLak}
        displayTotal={displayTotal}
        currency={currency}
        onCurrencyChange={setCurrency}
        paymentMethod={paymentMethod}
        onPaymentMethodChange={setPaymentMethod}
        cashReceived={cashReceived}
        onCashReceivedChange={setCashReceived}
        changeLak={changeLak}
        submitting={submitting}
        onCheckout={handleCheckout}
      />
      <ReceiptModal receipt={lastReceipt} onClose={() => setLastReceipt(null)} />
    </div>
  );
}
