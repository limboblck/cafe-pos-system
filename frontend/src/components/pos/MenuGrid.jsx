import { useState } from "react";
import { Bell, Coffee, Plus, Search, Sparkles } from "lucide-react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { cn } from "../../lib/utils";
import { formatLak, getItemUnitPriceLak } from "../../lib/money";

export default function MenuGrid({
  menu,
  filteredMenu,
  categoryCards,
  category,
  onSelectCategory,
  search,
  onSearchChange,
  selectedVariants,
  onSelectVariant,
  onAddToCart,
  notice,
  error,
}) {
  const [failedImages, setFailedImages] = useState({});
  return (
    <section className="lg:col-span-8 space-y-4">
      <Card className="p-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#9b9086]" />
            <Input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ຄົ້ນຫາເມນູ..."
              className="pl-9 rounded-full"
            />
          </div>
          <Button
            size="sm"
            variant={category === "All" ? "active" : "outline"}
            className="rounded-full"
            onClick={() => onSelectCategory("All")}
          >
            All ({menu.length})
          </Button>
          <div className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full border border-[#e6dfd6] bg-[#fbf9f6] text-[#6c6259]">
            <Bell className="h-4 w-4" />
          </div>
        </div>
      </Card>

      {categoryCards.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {categoryCards.slice(0, 3).map((cat, idx) => {
            const active = category === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onSelectCategory(active ? "All" : cat.name)}
                className={cn(
                  "text-left rounded-2xl border p-4 transition-all",
                  active
                    ? "border-[#6b3f26] bg-[#6b3f26] text-white shadow-soft"
                    : "border-[#e6dfd6] bg-white text-[#1e1916] hover:border-[#cbbba9]"
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                      active ? "bg-white/15 text-white" : "bg-[#e6f5ed] text-[#1f7a4d]"
                    )}
                  >
                    {idx === 2 ? "Popular" : "Available"}
                  </span>
                  <Sparkles className="h-4 w-4 opacity-75" />
                </div>
                <div className="mt-4 text-lg font-bold">{cat.name}</div>
                <div className={cn("text-xs", active ? "text-white/80" : "text-[#6c6259]")}>
                  {cat.count} items
                </div>
              </button>
            );
          })}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-[#b7e4c7] bg-[#e6f5ed] px-4 py-3 text-sm font-medium text-[#1f7a4d]">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-[#f4c7c3] bg-[#fef3f2] px-4 py-3 text-sm font-medium text-[#b42318]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {filteredMenu.map((item) => {
          const variants = Array.isArray(item.variants) ? item.variants : [];
          const activeVariant =
            variants.find((v) => v.id === selectedVariants[item.id]) || variants[0] || null;
          const priceLak = getItemUnitPriceLak(item, activeVariant);

          return (
            <Card
              key={item.id}
              className="flex flex-col justify-between p-3.5 transition-all hover:border-[#6b3f26]/60"
            >
              <div className="space-y-2.5">
                <div className="flex h-28 items-center justify-center rounded-xl bg-[#fbf9f6] border border-[#efe9e1] overflow-hidden">
                  {item.image_url && !failedImages[item.id ?? item.name] ? (
                    <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" onError={() => setFailedImages((prev) => ({ ...prev, [item.id ?? item.name]: true }))} />
                  ) : (
                    <Coffee className="h-9 w-9 text-[#6b3f26]/70" />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#1e1916] line-clamp-1">{item.name}</h3>
                  <p className="text-xs font-semibold tabular-nums text-[#6c6259]">
                    {formatLak(priceLak)}
                  </p>
                </div>
                {variants.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {variants.map((v) => {
                      const isSelected = activeVariant?.id === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => onSelectVariant(item.id, v.id)}
                          className={cn(
                            "rounded-md border px-2 py-0.5 text-[11px] font-medium",
                            isSelected
                              ? "border-[#6b3f26] bg-[#f3e8df] text-[#6b3f26]"
                              : "border-[#e6dfd6] bg-[#fbf9f6] text-[#6c6259]"
                          )}
                        >
                          {v.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between pt-2 border-t border-[#efe9e1]">
                <Badge tone="neutral">{item.category || "Drink"}</Badge>
                <button
                  type="button"
                  onClick={() => onAddToCart(item)}
                  aria-label={`Add ${item.name}`}
                  className="grid h-8 w-8 place-items-center rounded-full border border-[#6b3f26] bg-[#6b3f26] text-white transition hover:bg-[#55311d]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
