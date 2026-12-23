import { useEffect, useState } from "react";
import api from "../api/client";

export default function ModifierModal({ item, variant, onClose, onConfirm }) {
  const [modifiers, setModifiers] = useState({ sweetness_levels: [], toppings: [] });
  const [sweetness, setSweetness] = useState("100");
  const [selectedToppings, setSelectedToppings] = useState([]);
  const [note, setNote] = useState("");

  useEffect(() => {
    api.get("/modifiers").then((res) => setModifiers(res.data)).catch(() => {});
  }, []);

  if (!item) return null;

  function toggleTopping(topping) {
    setSelectedToppings((prev) => {
      const exists = prev.some((t) => t.id === topping.id);
      return exists ? prev.filter((t) => t.id !== topping.id) : [...prev, topping];
    });
  }

  const basePlusVariant = Number(item.base_price) + Number(variant?.price_delta || 0);
  const toppingsTotal = selectedToppings.reduce((sum, t) => sum + Number(t.price_delta || 0), 0);
  const unitPrice = basePlusVariant + toppingsTotal;

  function handleConfirm() {
    onConfirm({
      menu_item_id: item.id,
      variant_id: variant?.id || null,
      name: item.name,
      variantName: variant?.name || "Standard",
      sweetness,
      toppings: selectedToppings,
      modifiers_json: JSON.stringify({
        sweetness,
        toppings: selectedToppings.map((t) => ({ id: t.id, name: t.name, price_delta: t.price_delta })),
      }),
      unitPrice,
      qty: 1,
      note: note.trim(),
    });
    onClose();
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 50,
      }}
    >
      <div style={{ background: "#fff", padding: 20, borderRadius: 10, width: 380, maxWidth: "92vw" }}>
        <h3 style={{ marginTop: 0 }}>
          {item.name} ({variant?.name || "Standard"})
        </h3>

        <div style={{ marginBottom: 12 }}>
          <strong>Sweetness</strong>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
            {modifiers.sweetness_levels.map((s) => (
              <button
                key={s.code}
                type="button"
                onClick={() => setSweetness(s.code)}
                style={{
                  padding: "6px 10px",
                  borderRadius: 6,
                  border: "1px solid #888",
                  background: sweetness === s.code ? "#111" : "#fff",
                  color: sweetness === s.code ? "#fff" : "#111",
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: 12 }}>
          <strong>Toppings</strong>
          <div style={{ display: "grid", gap: 6, marginTop: 6 }}>
            {modifiers.toppings.map((t) => {
              const checked = selectedToppings.some((x) => x.id === t.id);
              return (
                <label key={t.id} style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <span>
                    <input type="checkbox" checked={checked} onChange={() => toggleTopping(t)} /> {t.name}
                  </span>
                  <span>+{Number(t.price_delta).toLocaleString()}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div style={{ marginBottom: 14 }}>
          <input
            type="text"
            placeholder="Note (e.g. less ice)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            style={{ width: "100%", padding: 8, boxSizing: "border-box" }}
          />
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong>Unit: {unitPrice.toLocaleString()} LAK</strong>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" onClick={onClose}>Cancel</button>
            <button type="button" onClick={handleConfirm}>Add to Cart</button>
          </div>
        </div>
      </div>
    </div>
  );
}
