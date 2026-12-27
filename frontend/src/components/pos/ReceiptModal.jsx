import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { formatLak } from "../../lib/money";

export default function ReceiptModal({ receipt, onClose }) {
  if (!receipt) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 print:bg-white">
      <Card className="w-full max-w-sm p-6 space-y-4">
        <div className="border-b border-dashed border-[#d8cfc4] pb-3 text-center">
          <div className="text-base font-bold text-[#1e1916]">Cafe POS Receipt</div>
          <div className="text-xs text-[#6c6259]">
            Order #{receipt.id} · {receipt.createdAt}
          </div>
          <div className="text-xs text-[#6c6259]">
            {receipt.customerName}
            {receipt.tableCode ? ` · ${receipt.tableCode}` : ""}
          </div>
        </div>

        <div className="space-y-2 text-xs">
          {receipt.items.map((it) => (
            <div key={it.key} className="flex justify-between">
              <span>
                {it.qty}x {it.name}
                {it.variant_name ? ` (${it.variant_name})` : ""}
              </span>
              <span className="font-semibold tabular-nums">
                {formatLak(it.unit_lak * it.qty)}
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-1 border-t border-dashed border-[#d8cfc4] pt-3 text-xs">
          <div className="flex justify-between text-sm font-bold">
            <span>Total</span>
            <span className="tabular-nums">{receipt.totalDisplay}</span>
          </div>
          {receipt.paymentMethod === "cash" && receipt.currency === "LAK" && (
            <div className="flex justify-between text-[#1f7a4d]">
              <span>Change</span>
              <span className="font-semibold tabular-nums">
                {formatLak(receipt.changeLak)}
              </span>
            </div>
          )}
        </div>

        <div className="flex gap-2 pt-2 print:hidden">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Close
          </Button>
          <Button className="flex-1" onClick={() => window.print()}>
            Print
          </Button>
        </div>
      </Card>
    </div>
  );
}
