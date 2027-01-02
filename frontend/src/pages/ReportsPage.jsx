import { useEffect, useMemo, useState } from "react";
import api from "../api/client";

const PERIODS = [
  { key: "day", label: "ວັນ (Day)" },
  { key: "week", label: "ສັບດາ (Week)" },
  { key: "month", label: "ເດືອນ (Month)" },
  { key: "year", label: "ປີ (Year)" },
];

const formatLak = (v) =>
  `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Number(v || 0))} LAK`;

export default function ReportsPage({ user, onLogout, onSwitchPage }) {
  const [period, setPeriod] = useState("day");
  const [anchorDate, setAnchorDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState(null);

  const loadReport = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/reports/summary", {
        params: { period, date: anchorDate },
      });
      setReport(data);
    } catch (err) {
      if (period === "day") {
        try {
          const { data } = await api.get("/reports/daily", { params: { date: anchorDate } });
          setReport({
            period: "day",
            range_label: anchorDate,
            kpis: {
              orders: data?.orders_count ?? 0,
              voided_orders: data?.voided_count ?? 0,
              gross_lak: data?.gross_total ?? 0,
              discount_lak: data?.discount_total ?? 0,
              net_lak: data?.net_total ?? 0,
              avg_ticket_lak:
                data?.orders_count > 0 ? Math.round((data?.net_total || 0) / data.orders_count) : 0,
              delta_pct: null,
            },
            series: [],
            payment_breakdown: [],
            top_items: [],
            orders: data?.orders ?? [],
          });
          return;
        } catch (_) {}
      }
      setError(err?.response?.data?.detail || "ໂຫຼດລາຍງານບໍ່ສຳເລັດ");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [period, anchorDate]);

  const kpis = report?.kpis || {
    orders: 0,
    voided_orders: 0,
    gross_lak: 0,
    discount_lak: 0,
    net_lak: 0,
    avg_ticket_lak: 0,
    delta_pct: null,
  };

  const series = report?.series || [];
  const maxSeriesVal = useMemo(
    () => Math.max(1, ...series.map((s) => Number(s.net_lak ?? s.total ?? 0))),
    [series]
  );

  const filteredOrders = useMemo(() => {
    const list = report?.orders || [];
    if (statusFilter === "all") return list;
    return list.filter((o) => String(o.status || "").toLowerCase() === statusFilter);
  }, [report, statusFilter]);

  const exportCsv = () => {
    const rows = [
      ["Period", "AnchorDate", "Orders", "Voided", "GrossLAK", "DiscountLAK", "NetLAK"],
      [
        period,
        anchorDate,
        kpis.orders,
        kpis.voided_orders,
        kpis.gross_lak,
        kpis.discount_lak,
        kpis.net_lak,
      ],
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${String(c ?? "").replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cafe-report-${period}-${anchorDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
<div className="min-h-screen bg-[#fbf9f6] p-6 text-[#1e1916]">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#efe9e1] bg-white p-5 shadow-xs">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Reports & Analytics</h1>
            <p className="text-sm text-[#6c6259]">
              {report?.range_label ? `ຊ່ວງເວລາ: ${report.range_label}` : `ອ້າງອີງວັນທີ: ${anchorDate}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-xl bg-[#f5f1eb] p-1">
              {PERIODS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPeriod(p.key)}
                  className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                    period === p.key
                      ? "bg-[#6b3f26] text-white shadow-xs"
                      : "text-[#5c5249] hover:text-[#1e1916]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <input
              type="date"
              value={anchorDate}
              onChange={(e) => setAnchorDate(e.target.value)}
              className="rounded-xl border border-[#e3dbd0] bg-[#fbf9f6] px-3 py-2 text-sm font-medium text-[#1e1916]"
            />

            <button
              type="button"
              onClick={loadReport}
              className="rounded-xl border border-[#e3dbd0] bg-white px-3.5 py-2 text-sm font-semibold hover:bg-[#f5f1eb]"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>

            <button
              type="button"
              onClick={exportCsv}
              className="rounded-xl border border-[#e3dbd0] bg-white px-3.5 py-2 text-sm font-semibold hover:bg-[#f5f1eb]"
            >
              Export CSV
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl bg-[#6b3f26] px-4 py-2 text-sm font-semibold text-white hover:bg-[#57321d]"
            >
              Print Report
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <KpiCard
            title="Net Revenue"
            value={formatLak(kpis.net_lak)}
            badge={kpis.delta_pct !== null && kpis.delta_pct !== undefined ? `${kpis.delta_pct}%` : null}
            highlight
          />
          <KpiCard title="Gross Revenue" value={formatLak(kpis.gross_lak)} />
          <KpiCard title="Discount Total" value={formatLak(kpis.discount_lak)} />
          <KpiCard title="Orders" value={String(kpis.orders ?? 0)} />
          <KpiCard title="Avg Ticket" value={formatLak(kpis.avg_ticket_lak)} />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#efe9e1] bg-white p-5 lg:col-span-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold">Sales Trend ({period.toUpperCase()})</h2>
              <span className="text-xs text-[#6c6259]">Voided: {kpis.voided_orders ?? 0}</span>
            </div>

            {series.length === 0 ? (
              <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-[#e5ddd2] bg-[#fbf9f6] text-sm text-[#6c6259]">
                ຍັງບໍ່ມີຂໍ້ມູນ series ສຳລັບຊ່ວງເວລານີ້
              </div>
            ) : (
              <div className="flex h-56 items-end gap-2 rounded-xl bg-[#fbf9f6] p-4">
                {series.map((pt, idx) => {
                  const val = Number(pt.net_lak ?? pt.total ?? 0);
                  const pct = Math.max(4, Math.round((val / maxSeriesVal) * 100));
                  return (
                    <div key={pt.label || idx} className="flex flex-1 flex-col items-center gap-1.5">
                      <div className="flex h-40 w-full items-end">
                        <div
                          title={`${pt.label}: ${formatLak(val)}`}
                          style={{ height: `${pct}%` }}
                          className="w-full rounded-t-lg bg-[#6b3f26]/85 transition-all hover:bg-[#6b3f26]"
                        />
                      </div>
                      <span className="max-w-full truncate text-[11px] text-[#6c6259]">{pt.label}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#efe9e1] bg-white p-5 lg:col-span-4">
            <h2 className="mb-4 text-base font-bold">Top Menu Items</h2>
            {(report?.top_items || []).length === 0 ? (
              <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-[#e5ddd2] bg-[#fbf9f6] text-sm text-[#6c6259]">
                ຍັງບໍ່ມີຂໍ້ມູນເມນູຂາຍດີ
              </div>
            ) : (
              <div className="space-y-3">
                {report.top_items.slice(0, 6).map((item, idx) => (
                  <div
                    key={item.id || item.name || idx}
                    className="flex items-center justify-between rounded-xl border border-[#f2ece4] bg-[#fbf9f6] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{item.name}</p>
                      <p className="text-xs text-[#6c6259]">Qty: {item.qty ?? 0}</p>
                    </div>
                    <span className="text-sm font-bold tabular-nums text-[#6b3f26]">
                      {formatLak(item.revenue_lak ?? 0)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#efe9e1] bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold">Orders in Period</h2>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[#e3dbd0] bg-[#fbf9f6] px-3 py-1.5 text-sm"
            >
              <option value="all">All Status</option>
              <option value="completed">Completed</option>
              <option value="paid">Paid</option>
              <option value="voided">Voided</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#efe9e1] text-xs uppercase text-[#6c6259]">
                  <th className="py-2.5 pr-4">Queue</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Payment</th>
                  <th className="py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-[#6c6259]">
                      ບໍ່ມີອໍເດີ້ໃນຊ່ວງເວລາທີ່ເລືອກ
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((o) => (
                    <tr key={o.id} className="border-b border-[#f5f1eb]">
                      <td className="py-2.5 pr-4 font-semibold">#{o.queue_number ?? o.id}</td>
                      <td className="py-2.5 pr-4">{o.status || "-"}</td>
                      <td className="py-2.5 pr-4">{o.payment_method || "-"}</td>
                      <td className="py-2.5 text-right font-semibold tabular-nums">
                        {formatLak(o.total_lak ?? o.total ?? 0)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}

function KpiCard({ title, value, badge, highlight = false }) {
  return (
    <div
      className={`rounded-2xl border p-4 ${
        highlight
          ? "border-[#6b3f26]/30 bg-[#6b3f26] text-white"
          : "border-[#efe9e1] bg-white text-[#1e1916]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className={`text-xs font-medium ${highlight ? "text-white/80" : "text-[#6c6259]"}`}>{title}</p>
        {badge && (
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              highlight ? "bg-white/15 text-white" : "bg-[#f3ece5] text-[#6b3f26]"
            }`}
          >
            {badge}
          </span>
        )}
      </div>
      <p className="mt-2 text-xl font-bold tabular-nums">{value}</p>
    </div>
  );
}
