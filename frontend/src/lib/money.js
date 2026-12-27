export function formatLak(val) {
  return `${Number(val || 0).toLocaleString("en-US")} LAK`;
}

export function getBasePriceLak(item) {
  const raw =
    item?.base_price ??
    item?.base_price_lak ??
    item?.price_lak ??
    item?.price ??
    0;
  const num = Number(raw);
  return Number.isFinite(num) ? num : 0;
}

export function getItemUnitPriceLak(item, variant) {
  const baseLak = getBasePriceLak(item);
  if (!variant) return baseLak;

  if (variant.price_delta !== undefined && variant.price_delta !== null) {
    return baseLak + Number(variant.price_delta || 0);
  }
  if (variant.price_delta_lak !== undefined && variant.price_delta_lak !== null) {
    return baseLak + Number(variant.price_delta_lak || 0);
  }
  if (variant.price !== undefined && variant.price !== null) {
    const vPrice = Number(variant.price);
    if (Number.isFinite(vPrice) && vPrice > 0) return vPrice;
  }
  return baseLak;
}

export function getUsdRate(settings) {
  return Number(
    settings?.rates?.USD_TO_LAK ??
      settings?.usd_to_lak ??
      settings?.exchange_rate_usd ??
      0
  );
}

export const toNum = (v) => {
  const n = Number(String(v ?? 0).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};

export const getOrderTotal = (o) =>
  toNum(o?.total ?? o?.grand_total ?? o?.total_lak ?? o?.subtotal);
