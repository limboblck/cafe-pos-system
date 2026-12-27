import { Receipt } from "lucide-react";
import { Card } from "../ui/card";
import { formatLak } from "../../lib/money";

export default function OrderDetailDrawer({ order }) {
  return (
    <Card className="lg:col-span-4 p-5 space-y-4 lg:sticky lg:top-20">
      <div className="flex items-center gap-2 border-b border-[#efe9e1] pb-3">
        <Receipt className="h-4 w-4 text-[#6b3f26]" />
        <h2 className="text-sm font-bold">Order Detail</h2>
      </div>

      {!order ? (
        <p className="text-xs text-[#6c6259]">Select an order to inspect items.</p>
      ) : (
        <div className="space-y-3 text-xs">
          <div className="flex justify-between">
            <span className="text-[#6c6259]">Order</span>
            <span className="font-bold">#{order.order_number ?? order.id}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#6c6259]">Customer</span>
            <span>{order.customer_name || "Walk-in"}</span>
          </div>
          <div className="divide-y divide-[#efe9e1] rounded-xl border border-[#efe9e1] bg-[#fbf9f6]">
            {(order.items || []).map((item, idx) => (
              <div key={item.id ?? idx} className="flex items-center justify-between p-2.5">
                <div>
                  <div className="font-semibold text-[#1e1916]">
                    {item.qty}x {item.name || item.menu_item_name || "Item"}
                  </div>
                  {item.variant_name && (
                    <div className="text-[11px] text-[#6c6259]">{item.variant_name}</div>
                  )}
                </div>
                <div className="font-semibold tabular-nums">
                  {formatLak(item.line_total ?? item.unit_price * item.qty ?? 0)}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-between border-t border-[#efe9e1] pt-3 text-sm font-bold">
            <span>Total</span>
            <span className="tabular-nums text-[#6b3f26]">
              {formatLak(order.total ?? order.grand_total ?? order.total_lak ?? order.total_amount ?? order.subtotal ?? 0)}
            </span>
          </div>
        </div>
      )}
    </Card>
  );
}
