import { useEffect, useState } from "react";
import api from "../api/client";

function formatMoneyTriple(obj) {
  if (!obj) return "-";
  const lak = Number(obj.LAK || 0).toLocaleString();
  const thb = Number(obj.THB || 0).toLocaleString();
  const usd = Number(obj.USD || 0).toLocaleString();
  return `${lak} / ${thb} / ${usd}`;
}

export default function ShiftsPage({ user }) {
  const [current, setCurrent] = useState(null);
  const [history, setHistory] = useState([]);
  const [openingLak, setOpeningLak] = useState("0");
  const [openingThb, setOpeningThb] = useState("0");
  const [openingUsd, setOpeningUsd] = useState("0");
  const [closingLak, setClosingLak] = useState("0");
  const [closingThb, setClosingThb] = useState("0");
  const [closingUsd, setClosingUsd] = useState("0");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const role = String(user?.role || "").toLowerCase();
  const canManage = role === "admin" || role === "cashier";

  async function loadShifts() {
    setLoading(true);
    setError("");
    try {
      const [curRes, listRes] = await Promise.allSettled([
        api.get("/shifts/current"),
        api.get("/shifts?limit=30"),
      ]);

      const errors = [];
      let active = null;

      if (curRes.status === "fulfilled") {
        active = curRes.value.data?.shift || null;
        setCurrent(active);
        if (active?.expected) {
          setClosingLak(String(active.expected.LAK ?? 0));
          setClosingThb(String(active.expected.THB ?? 0));
          setClosingUsd(String(active.expected.USD ?? 0));
        }
      } else {
        const err = curRes.reason;
        errors.push(
          err?.response?.status === 403
            ? "Current shift requires admin or cashier permission."
            : err?.response?.data?.detail || "Failed to load current shift"
        );
      }

      if (listRes.status === "fulfilled") {
        setHistory(Array.isArray(listRes.value.data) ? listRes.value.data : []);
      } else {
        const err = listRes.reason;
        errors.push(
          err?.response?.status === 403
            ? "Shift history requires admin or cashier permission."
            : err?.response?.data?.detail || "Failed to load shift history"
        );
      }

      if (errors.length) {
        setError(errors.join(" • "));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadShifts();
  }, []);

  async function handleOpenShift(e) {
    e.preventDefault();
    if (!canManage || submitting) return;
    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      await api.post("/shifts/open", {
        opening_lak: Number(openingLak || 0),
        opening_thb: Number(openingThb || 0),
        opening_usd: Number(openingUsd || 0),
        note: note.trim() || null,
      });
      setNote("");
      setMessage("Shift opened successfully.");
      await loadShifts();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to open shift");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCloseShift(e) {
    e.preventDefault();
    if (!canManage || !current || submitting) return;
    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      await api.post(`/shifts/${current.id}/close`, {
        closing_lak: Number(closingLak || 0),
        closing_thb: Number(closingThb || 0),
        closing_usd: Number(closingUsd || 0),
        note: note.trim() || null,
      });
      setNote("");
      setMessage(`Shift #${current.id} closed and reconciled.`);
      await loadShifts();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to close shift");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 text-[#2d1e14]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#24170f]">
            Shifts
          </h1>
          <p className="mt-0.5 text-sm text-[#7a6656]">
            Shifts &amp; Cash Drawer — {user?.full_name || user?.email || "Staff"}
          </p>
        </div>

        <button
          type="button"
          onClick={loadShifts}
          disabled={loading || submitting}
          className="rounded-xl border border-[#dfd3c3] bg-[#fffdf9] px-4 py-2 text-sm font-medium text-[#4a3525] transition hover:bg-[#f5efe6] disabled:opacity-50"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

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

      {!canManage ? (
        <div className="rounded-2xl border border-[#e6ddd2] bg-[#fbf7f2] px-4 py-3.5 text-sm text-[#6d5644]">
          View-only access: only Admin and Cashier can open or close cash shifts.
        </div>
      ) : !current ? (
        <form
          onSubmit={handleOpenShift}
          className="space-y-4 rounded-2xl border border-[#e6ddd2] bg-[#fffdf9] p-5 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#2d1e14]">Open New Shift</h2>
            <span className="rounded-full bg-[#f5efe6] px-2.5 py-0.5 text-xs text-[#6d5644]">
              No active shift
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#4a3525]">Opening LAK</span>
              <input
                type="number"
                step="any"
                value={openingLak}
                onChange={(e) => setOpeningLak(e.target.value)}
                className="w-full rounded-xl border border-[#dfd3c3] bg-white px-3.5 py-2.5 text-sm text-[#2d1e14] outline-none transition focus:border-[#5c3a21]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#4a3525]">Opening THB</span>
              <input
                type="number"
                step="any"
                value={openingThb}
                onChange={(e) => setOpeningThb(e.target.value)}
                className="w-full rounded-xl border border-[#dfd3c3] bg-white px-3.5 py-2.5 text-sm text-[#2d1e14] outline-none transition focus:border-[#5c3a21]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#4a3525]">Opening USD</span>
              <input
                type="number"
                step="any"
                value={openingUsd}
                onChange={(e) => setOpeningUsd(e.target.value)}
                className="w-full rounded-xl border border-[#dfd3c3] bg-white px-3.5 py-2.5 text-sm text-[#2d1e14] outline-none transition focus:border-[#5c3a21]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#4a3525]">Note</span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Morning shift"
                className="w-full rounded-xl border border-[#dfd3c3] bg-white px-3.5 py-2.5 text-sm text-[#2d1e14] outline-none transition focus:border-[#5c3a21]"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#5c3a21] px-4 py-2 text-sm font-medium text-[#fffaf4] transition hover:bg-[#472c18] disabled:opacity-50"
            >
              {submitting ? "Opening..." : "Open Shift"}
            </button>
          </div>
        </form>
      ) : (
        <form
          onSubmit={handleCloseShift}
          className="space-y-4 rounded-2xl border border-[#e6ddd2] bg-[#fffdf9] p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#2d1e14]">
              Active Shift #{current.id} (Opened by {current.opened_by})
            </h2>
            <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-medium text-emerald-700">
              OPEN
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {["LAK", "THB", "USD"].map((cur) => (
              <div
                key={cur}
                className="rounded-xl border border-[#e6ddd2] bg-[#fbf7f2] p-3.5 text-sm"
              >
                <div className="font-semibold text-[#2d1e14]">{cur}</div>
                <div className="mt-1.5 space-y-0.5 text-xs text-[#6d5644]">
                  <div>Opening: {Number(current.opening?.[cur] || 0).toLocaleString()}</div>
                  <div>Cash Sales: {Number(current.cash_sales?.[cur] || 0).toLocaleString()}</div>
                  <div className="font-medium text-[#2d1e14]">
                    Expected: {Number(current.expected?.[cur] || 0).toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#4a3525]">Counted LAK</span>
              <input
                type="number"
                step="any"
                value={closingLak}
                onChange={(e) => setClosingLak(e.target.value)}
                className="w-full rounded-xl border border-[#dfd3c3] bg-white px-3.5 py-2.5 text-sm text-[#2d1e14] outline-none transition focus:border-[#5c3a21]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#4a3525]">Counted THB</span>
              <input
                type="number"
                step="any"
                value={closingThb}
                onChange={(e) => setClosingThb(e.target.value)}
                className="w-full rounded-xl border border-[#dfd3c3] bg-white px-3.5 py-2.5 text-sm text-[#2d1e14] outline-none transition focus:border-[#5c3a21]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#4a3525]">Counted USD</span>
              <input
                type="number"
                step="any"
                value={closingUsd}
                onChange={(e) => setClosingUsd(e.target.value)}
                className="w-full rounded-xl border border-[#dfd3c3] bg-white px-3.5 py-2.5 text-sm text-[#2d1e14] outline-none transition focus:border-[#5c3a21]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#4a3525]">Closing Note</span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="End of shift note"
                className="w-full rounded-xl border border-[#dfd3c3] bg-white px-3.5 py-2.5 text-sm text-[#2d1e14] outline-none transition focus:border-[#5c3a21]"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#5c3a21] px-4 py-2 text-sm font-medium text-[#fffaf4] transition hover:bg-[#472c18] disabled:opacity-50"
            >
              {submitting ? "Closing..." : "Close & Reconcile Shift"}
            </button>
          </div>
        </form>
      )}

      <section className="space-y-3 rounded-2xl border border-[#e6ddd2] bg-[#fffdf9] p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#2d1e14]">Shift History</h2>
          <span className="text-xs text-[#8a7360]">{history.length} records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#e6ddd2] text-xs font-semibold uppercase tracking-wide text-[#7a6656]">
                <th className="px-3 py-2.5">ID</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Opened By</th>
                <th className="px-3 py-2.5">Expected (LAK/THB/USD)</th>
                <th className="px-3 py-2.5">Variance (LAK/THB/USD)</th>
                <th className="px-3 py-2.5">Opened At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0e8de]">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-sm text-[#8a7360]">
                    {loading ? "Loading shift history..." : "No shift records found."}
                  </td>
                </tr>
              ) : (
                history.map((s) => (
                  <tr key={s.id} className="hover:bg-[#fbf7f2]">
                    <td className="px-3 py-2.5 font-medium text-[#2d1e14]">#{s.id}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={
                          s.status === "open"
                            ? "rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                            : "rounded-full bg-[#f3ebe1] px-2.5 py-0.5 text-xs font-medium text-[#6d5644]"
                        }
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[#4a3525]">{s.opened_by}</td>
                    <td className="px-3 py-2.5 text-[#4a3525]">
                      {formatMoneyTriple(s.expected)}
                    </td>
                    <td className="px-3 py-2.5 text-[#4a3525]">
                      {formatMoneyTriple(s.variance)}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#7a6656]">
                      {s.opened_at ? s.opened_at.replace("T", " ").slice(0, 19) : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
