import { Minus, Plus, Receipt, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { cn } from "../../lib/utils";
import { formatLak } from "../../lib/money";

export default function ReceiptPanel({
  cart,
  onClearCart,
  onUpdateQty,
  orderType,
  onOrderTypeChange,
  customerName,
  onCustomerNameChange,
  tableCode,
  onTableCodeChange,
  subtotalLak,
  displayTotal,
  currency,
  onCurrencyChange,
  paymentMethod,
  onPaymentMethodChange,
  cashReceived,
  onCashReceivedChange,
  changeLak,
  submitting,
  onCheckout,
}) {
  return (
    <aside className="lg:col-span-4 lg:sticky lg:top-20">
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#efe9e1] pb-3">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-[#6b3f26]" />
            <div>
              <h2 className="text-sm font-bold text-[#1e1916]">Purchase Receipt</h2>
              <p className="text-[11px] text-[#6c6259]">Live counter order</p>
            </div>
          </div>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={onClearCart}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#b42318]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 rounded-full border border-[#e6dfd6] bg-[#fbf9f6] p-1 text-xs font-semibold">
          {[
            { id: "dine_in", label: "Dine In" },
            { id: "take_away", label: "Take Away" },
            { id: "online", label: "Order Online" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onOrderTypeChange(t.id)}
              className={cn(
                "rounded-full py-1.5 transition",
                orderType === t.id ? "bg-[#6b3f26] text-white" : "text-[#6c6259]"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-1 text-[11px] font-semibold text-[#6c6259]">
            <span>Customer name</span>
            <Input
              value={customerName}
              onChange={(e) => onCustomerNameChange(e.target.value)}
              placeholder="Walk-in"
              className="h-9 text-xs"
            />
          </label>
          <label className="space-y-1 text-[11px] font-semibold text-[#6c6259]">
            <span>Table</span>
            <select
              value={tableCode}
              onChange={(e) => onTableCodeChange(e.target.value)}
              disabled={orderType !== "dine_in"}
              className="h-9 w-full rounded-[10px] border border-[#e6dfd6] bg-white px-2.5 text-xs font-medium text-[#1e1916]"
            >
              <option value="B12 - Indoor">B12 - Indoor</option>
              <option value="T01 - Counter">T01 - Counter</option>
              <option value="P04 - Patio">P04 - Patio</option>
            </select>
          </label>
        </div>

        {cart.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#e6dfd6] bg-[#fbf9f6] py-8 text-center">
            <ShoppingBag className="mx-auto h-5 w-5 text-[#9b9086]" />
            <p className="mt-1.5 text-xs font-semibold text-[#6c6259]">Order list is empty</p>
          </div>
        ) : (
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {cart.map((c) => (
              <div
                key={c.key}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#efe9e1] bg-[#fbf9f6] p-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#1e1916]">{c.name}</p>
                  <p className="text-[11px] text-[#6c6259]">
                    {c.variant_name ? `${c.variant_name} · ` : ""}
                    {formatLak(c.unit_lak)}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => onUpdateQty(c.key, -1)}>
                    <Minus className="h-3 w-3" />
                  </Button>
                  <span className="w-5 text-center text-xs font-bold tabular-nums">{c.qty}</span>
                  <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => onUpdateQty(c.key, 1)}>
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-2.5 border-t border-[#efe9e1] pt-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#6c6259]">Subtotal</span>
            <span className="text-sm font-bold tabular-nums text-[#1e1916]">{displayTotal}</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value)}
              className="h-9 rounded-[10px] border border-[#e6dfd6] bg-white px-2.5 text-xs font-semibold"
            >
              <option value="LAK">LAK</option>
              <option value="USD">USD</option>
            </select>
            <select
              value={paymentMethod}
              onChange={(e) => onPaymentMethodChange(e.target.value)}
              className="h-9 rounded-[10px] border border-[#e6dfd6] bg-white px-2.5 text-xs font-semibold"
            >
              <option value="cash">Cash</option>
              <option value="transfer">Transfer / QR</option>
              <option value="split">Split</option>
            </select>
          </div>

          {paymentMethod === "cash" && currency === "LAK" && (
            <div className="space-y-1.5">
              <Input
                type="number"
                min="0"
                step="1000"
                value={cashReceived}
                onChange={(e) => onCashReceivedChange(e.target.value)}
                placeholder="Cash received (LAK)"
                className="h-9 text-xs"
              />
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: "Exact", val: subtotalLak },
                  { label: "50k", val: 50000 },
                  { label: "100k", val: 100000 },
                  { label: "200k", val: 200000 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onCashReceivedChange(String(preset.val))}
                    className="rounded-lg border border-[#e6dfd6] bg-[#fbf9f6] py-1 text-[11px] font-semibold text-[#6b3f26] hover:bg-[#f3e8df]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#6c6259]">
                <span>Change</span>
                <span className="font-semibold tabular-nums text-[#1f7a4d]">
                  {formatLak(changeLak)}
                </span>
              </div>
            </div>
          )}

          <Button
            variant="default"
            size="lg"
            className="w-full rounded-full"
            disabled={cart.length === 0 || submitting}
            onClick={onCheckout}
          >
            {submitting ? "Processing..." : `Checkout · ${displayTotal}`}
          </Button>
        </div>
      </Card>
    </aside>
  );
}
