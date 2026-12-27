import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Flame, RefreshCw } from "lucide-react";
import api from "../api/client";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";

const NEXT_STATUS = {
  pending: "preparing",
  paid: "preparing",
  preparing: "ready",
  ready: "completed",
};

export default function BaristaPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  async function loadQueue() {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/orders");
      const list = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];
      const active = list.filter((o) => !["completed", "cancelled", "voided"].includes(String(o.status || "").toLowerCase()));
      setTickets(active);
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to load barista queue");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQueue();
    const timer = setInterval(loadQueue, 12000);
    return () => clearInterval(timer);
  }, []);

  async function advanceTicket(ticket) {
    const cur = String(ticket.status || "pending").toLowerCase();
    const next = NEXT_STATUS[cur] || "completed";
    setBusyId(ticket.id);
    setError("");
    try {
      await api.patch(`/orders/${ticket.id}/status`, { status: next });
      await loadQueue();
    } catch (err) {
      setError(err?.response?.data?.detail || "Could not update ticket status");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-[#6c6259]">
          <Flame className="h-4 w-4 text-[#6b3f26]" />
          <span className="font-semibold tabular-nums text-[#1e1916]">{tickets.length}</span>
          <span>active tickets in preparation</span>
        </div>
        <Button size="sm" variant="outline" className="rounded-full" onClick={loadQueue}>
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Sync Queue
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-[#f4c7c3] bg-[#fef3f2] px-4 py-3 text-sm font-medium text-[#b42318]">
          {error}
        </div>
      )}

      {tickets.length === 0 && !loading ? (
        <Card className="p-10 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-[#1f7a4d]" />
          <div className="mt-2 text-sm font-bold text-[#1e1916]">All caught up</div>
          <div className="text-xs text-[#6c6259]">No pending drink tickets right now.</div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {tickets.map((t) => {
            const st = String(t.status || "pending").toLowerCase();
            const next = NEXT_STATUS[st] || "completed";
            return (
              <Card key={t.id} className="flex flex-col justify-between p-5 space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2 border-b border-[#efe9e1] pb-3">
                    <div>
                      <div className="text-base font-bold text-[#1e1916]">
                        Order #{t.order_number ?? t.id}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-[#6c6259]">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{t.order_type || "dine_in"}</span>
                        {t.table_code && <span>· {t.table_code}</span>}
                      </div>
                    </div>
                    <Badge tone={st === "ready" ? "info" : st === "preparing" ? "warning" : "neutral"}>
                      {st}
                    </Badge>
                  </div>

                  <ul className="space-y-2">
                    {(t.items || []).map((item, i) => (
                      <li
                        key={item.id ?? i}
                        className="flex items-center justify-between rounded-xl bg-[#fbf9f6] px-3 py-2 text-sm"
                      >
                        <span className="font-semibold text-[#1e1916]">
                          {item.qty}x {item.name || item.menu_item_name || "Drink"}
                        </span>
                        {item.variant_name && (
                          <span className="rounded-md bg-[#f3e8df] px-2 py-0.5 text-xs font-medium text-[#6b3f26]">
                            {item.variant_name}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                <Button
                  className="w-full rounded-full capitalize"
                  disabled={busyId === t.id}
                  onClick={() => advanceTicket(t)}
                >
                  {busyId === t.id ? "Updating..." : `Mark ${next}`}
                </Button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
