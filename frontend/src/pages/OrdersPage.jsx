import React, { useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, Receipt } from "lucide-react";
import api from "../api/client";
import OrderDetailDrawer from "../components/orders/OrderDetailDrawer";

const STATUS_TABS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "preparing", label: "Preparing" },
  { key: "ready", label: "Ready" },
  { key: "completed", label: "Completed" },
  { key: "voided", label: "Cancelled" },
];

const toNum = (v) => {
  const n = Number(String(v ?? 0).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};

const getOrderTotal = (o) =>
  toNum(o?.total ?? o?.grand_total ?? o?.total_lak ?? o?.total_amount ?? o?.subtotal ?? 0);

const formatMoney = (amount, currency = "LAK") => {
  const n = toNum(amount);
  const code = currency || "LAK";
  if (code === "LAK") return `${Math.round(n).toLocaleString("en-US")} LAK`;
  return `${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${code}`;
};

const getStatusBadge = (status) => {
  switch (status) {
    case "completed":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "ready":
      return "bg-sky-50 text-sky-700 border-sky-200";
    case "preparing":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "voided":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-stone-100 text-stone-700 border-stone-200";
  }
};

const getPaymentMeta = (order) => {
  if (order?.status === "voided") {
    return {
      label: "Refunded / Voided",
      cls: "bg-rose-50 text-rose-700 border-rose-200",
    };
  }
  const payments = Array.isArray(order?.payments) ? order.payments : [];
  if (payments.length > 0 || ["pending", "preparing", "ready", "completed"].includes(order?.status)) {
    return {
      label: "Paid",
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }
  return {
    label: "Unpaid",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
  };
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const loadOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/orders", { params: { limit: 50 } });
      const list = Array.isArray(data) ? data : [];
      setOrders(list);
      if (selectedOrder) {
        const fresh = list.find((item) => item.id === selectedOrder.id);
        if (fresh) setSelectedOrder(fresh);
      }
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!q) return true;
      const idMatch = String(o.id ?? "").includes(q) || String(o.queue_no ?? "").includes(q);
      const customerMatch = String(o.customer_name ?? "walk-in").toLowerCase().includes(q);
      const tableMatch = String(o.table_label ?? o.table_no ?? "").toLowerCase().includes(q);
      return idMatch || customerMatch || tableMatch;
    });
  }, [orders, statusFilter, search]);

  const grossVolume = useMemo(
    () =>
      orders.reduce(
        (sum, o) => (o.status === "voided" ? sum : sum + getOrderTotal(o)),
        0
      ),
    [orders]
  );

  const handleVoidOrder = async (orderId) => {
    try {
      await api.post(`/orders/${orderId}/void`, { reason: "Voided from Orders page" });
      await loadOrders();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to void order");
    }
  };

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status: nextStatus });
      await loadOrders();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to update order status");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#2b2118]">Orders</h1>
          <p className="text-sm text-[#6c6259]">Order history, payment verification, and dispatch status</p>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          className="inline-flex items-center gap-2 rounded-xl border border-[#dfd5c7] bg-white px-4 py-2 text-sm font-medium text-[#2b2118] hover:bg-[#f7f2ea]"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#e7dfd3] bg-white p-5">
          <div className="text-xs font-medium text-[#6c6259]">Total Orders</div>
          <div className="mt-2 text-3xl font-semibold text-[#2b2118]">{orders.length}</div>
        </div>
        <div className="rounded-2xl border border-[#e7dfd3] bg-white p-5">
          <div className="text-xs font-medium text-[#6c6259]">Gross Volume</div>
          <div className="mt-2 text-3xl font-semibold text-[#2b2118]">
            {formatMoney(grossVolume, "LAK")}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7dfd3] bg-white p-4">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c7f73]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer, table..."
            className="w-full rounded-xl border border-[#e3dbd0] bg-[#faf7f2] py-2 pl-9 pr-3 text-sm text-[#2b2118] focus:border-[#8b5e34] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border-[#4b2e1e] bg-[#4b2e1e] text-white"
                    : "border-[#e3dbd0] bg-white text-[#5c5147] hover:bg-[#f7f2ea]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="overflow-hidden rounded-2xl border border-[#e7dfd3] bg-white lg:col-span-2">
          <div className="grid grid-cols-12 border-b border-[#efe9df] bg-[#faf7f2] px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#7c7065]">
            <div className="col-span-3">Order</div>
            <div className="col-span-3">Type / Table</div>
            <div className="col-span-3">Status & Payment</div>
            <div className="col-span-3 text-right">Total</div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-sm text-[#7c7065]">
              <Receipt className="mb-2 h-6 w-6 opacity-60" />
              No orders found
            </div>
          ) : (
            <div className="divide-y divide-[#f1ece3]">
              {filteredOrders.map((o) => {
                const isSelected = selectedOrder?.id === o.id;
                const pay = getPaymentMeta(o);
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setSelectedOrder(o)}
                    className={`grid w-full grid-cols-12 items-center px-5 py-4 text-left transition ${
                      isSelected ? "bg-[#f8f2ea]" : "hover:bg-[#fcfaf7]"
                    }`}
                  >
                    <div className="col-span-3">
                      <div className="text-sm font-semibold text-[#2b2118]">
                        #{o.queue_no ?? o.id}
                      </div>
                      <div className="text-xs text-[#7c7065]">
                        {o.customer_name || "Walk-in"}
                      </div>
                    </div>

                    <div className="col-span-3 text-xs text-[#6c6259]">
                      {o.order_type || "dine_in"}
                    </div>

                    <div className="col-span-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${getStatusBadge(
                            o.status
                          )}`}
                        >
                          {o.status}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${pay.cls}`}
                        >
                          {pay.label}
                        </span>
                      </div>
                    </div>

                    <div className="col-span-3 text-right text-sm font-semibold text-[#2b2118]">
                      {formatMoney(getOrderTotal(o), o.currency || "LAK")}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <OrderDetailDrawer
            order={selectedOrder || filteredOrders[0] || null}
            onClose={() => setSelectedOrder(null)}
            onVoid={handleVoidOrder}
            onStatusChange={handleStatusChange}
          />
        </div>
      </div>
    </div>
  );
}
