import React, { useEffect, useMemo, useState } from "react";
import { X, Upload } from "lucide-react";
import api from "../../api/client";

const EMPTY_FORM = {
  category_id: "",
  name: "",
  base_price: "",
  is_available: true,
  variants_text: "Hot:0,Iced:3000,Frappe:5000",
  image_url: "",
};

function formatVariantsText(variants) {
  if (!Array.isArray(variants) || variants.length === 0) return EMPTY_FORM.variants_text;
  return variants.map((v) => `${v.name}:${Number(v.price_delta ?? 0)}`).join(",");
}

function errorMessage(err, fallback) {
  const detail = err?.response?.data?.detail;
  return typeof detail === "string" ? detail : fallback;
}

export default function MenuItemModal({ open, categories = [], initialItem = null, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Always load real category names. The parent may only pass category IDs or
  // placeholders such as "Category 1".
  useEffect(() => {
    if (!open) return;
    let active = true;
    setError("");
    setLoadingCategories(true);
    setCategoryOptions([]);
    api.get("/menu/categories")
      .then(({ data }) => {
        if (!active) return;
        if (!Array.isArray(data)) throw new Error("Invalid category response");
        setCategoryOptions(data.filter((c) => c && c.id != null && typeof c.name === "string" && c.name.trim()));
      })
      .catch((err) => {
        if (active) setError(errorMessage(err, "Unable to load categories. Check the category API."));
      })
      .finally(() => { if (active) setLoadingCategories(false); });
    return () => { active = false; };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setForm(initialItem ? {
      category_id: String(initialItem.category_id ?? ""),
      name: initialItem.name ?? "",
      base_price: String(initialItem.base_price ?? ""),
      is_available: initialItem.is_available ?? true,
      variants_text: formatVariantsText(initialItem.variants),
      image_url: initialItem.image_url ?? "",
    } : { ...EMPTY_FORM });
  }, [open, initialItem]);

  const validCategoryIds = useMemo(() => new Set(categoryOptions.map((c) => String(c.id))), [categoryOptions]);

  if (!open) return null;

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const { data } = await api.post("/uploads/menu-image", formData);
      setForm((prev) => ({ ...prev, image_url: data.url || "" }));
    } catch (err) {
      setError(errorMessage(err, "Failed to upload image"));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const parseVariants = () => form.variants_text.split(",")
    .map((chunk) => chunk.trim()).filter(Boolean)
    .map((chunk) => {
      const colon = chunk.lastIndexOf(":");
      const name = (colon < 0 ? chunk : chunk.slice(0, colon)).trim();
      const delta = colon < 0 ? "0" : chunk.slice(colon + 1).trim();
      if (!name || !delta || !Number.isFinite(Number(delta))) {
        throw new Error("Variants must use Name:Price, for example Hot:0,Iced:3000");
      }
      return { name, price_delta: Number(delta) };
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!validCategoryIds.has(form.category_id)) {
      setError("Please select a category from the database.");
      return;
    }
    const price = Number(String(form.base_price).replace(/,/g, ""));
    if (!form.name.trim() || !Number.isFinite(price) || price < 0 || form.base_price === "") {
      setError("Enter an item name and a valid non-negative price.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        category_id: Number(form.category_id),
        name: form.name.trim(),
        base_price: price,
        is_available: Boolean(form.is_available),
        image_url: form.image_url.trim() || null,
        variants: parseVariants(),
      };
      // Matches backend/app/routers/menu.py: /api/menu and /api/menu/{item_id}.
      if (initialItem?.id) {
        await api.put(`/menu/${initialItem.id}`, payload);
      } else {
        await api.post("/menu", payload);
      }
      await onSaved?.();
      onClose?.();
    } catch (err) {
      setError(errorMessage(err, err?.message || "Failed to save menu item"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" role="presentation">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-[#e7dfd3] bg-white p-6 shadow-xl" role="dialog" aria-modal="true" aria-label={initialItem ? "Edit Menu Item" : "Add Menu Item"}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#2b2118]">{initialItem ? `Edit ${initialItem.name}` : "Add Menu Item"}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-[#6c6259] hover:bg-[#f5efe6]"><X className="h-5 w-5" /></button>
        </div>
        {error && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="modal-category" className="mb-1 block text-xs font-medium text-[#6c6259]">Category</label>
              <select id="modal-category" value={form.category_id} onChange={(e) => setForm((prev) => ({ ...prev, category_id: e.target.value }))} className="w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3 py-2 text-sm text-[#2b2118]" required disabled={loadingCategories}>
                <option value="">{loadingCategories ? "Loading categories..." : categoryOptions.length ? "Select category" : "No categories available"}</option>
                {categoryOptions.map((c) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="modal-price" className="mb-1 block text-xs font-medium text-[#6c6259]">Base Price (LAK)</label>
              <input id="modal-price" type="number" step="any" min="0" value={form.base_price} onChange={(e) => setForm((prev) => ({ ...prev, base_price: e.target.value }))} className="w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3 py-2 text-sm text-[#2b2118]" required />
            </div>
          </div>
          <div>
            <label htmlFor="modal-name" className="mb-1 block text-xs font-medium text-[#6c6259]">Item Name</label>
            <input id="modal-name" type="text" value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} className="w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3 py-2 text-sm text-[#2b2118]" required />
          </div>
          <div>
            <label htmlFor="modal-variants" className="mb-1 block text-xs font-medium text-[#6c6259]">Variants (Name:Delta, ...)</label>
            <input id="modal-variants" type="text" value={form.variants_text} onChange={(e) => setForm((prev) => ({ ...prev, variants_text: e.target.value }))} className="w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3 py-2 text-sm text-[#2b2118]" />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="modal-image" className="text-sm text-[#6c6259]">Image URL (optional)</label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#dfd5c7] bg-[#faf7f2] px-2.5 py-1 text-xs font-medium text-[#2b2118] hover:bg-[#f0e8dc]">
                <Upload className="h-3.5 w-3.5" />{uploading ? "Uploading..." : "Upload from Mac"}
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileUpload} disabled={uploading} className="sr-only" />
              </label>
            </div>
            <input id="modal-image" type="text" placeholder="https://... or /uploads/..." value={form.image_url} onChange={(e) => setForm((prev) => ({ ...prev, image_url: e.target.value }))} className="w-full rounded-xl border border-[#dfd5c7] bg-[#faf7f2] px-3 py-2 text-sm text-[#2b2118]" />
            {form.image_url && <img src={form.image_url} alt="Menu item preview" className="h-24 w-24 rounded-xl border border-[#e7dfd3] object-cover" />}
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-[#dfd5c7] bg-white px-4 py-2 text-sm font-medium text-[#5c5147] hover:bg-[#f7f2ea]">Cancel</button>
            <button type="submit" disabled={saving || uploading || loadingCategories || categoryOptions.length === 0} className="rounded-xl bg-[#4b2e1e] px-4 py-2 text-sm font-medium text-white hover:bg-[#3a2216] disabled:opacity-50">{saving ? "Saving..." : "Save Menu Item"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
