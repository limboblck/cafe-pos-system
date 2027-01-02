import { useEffect, useMemo, useState } from "react";
import {
  Coffee,
  Plus,
  FolderPlus,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import api from "../api/client";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { cn } from "../lib/utils";
import MenuItemModal from "../components/menu/MenuItemModal";

function formatLak(val) {
  return `${Number(val || 0).toLocaleString("en-US")} LAK`;
}

function parseVariantsText(raw) {
  return String(raw || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [name, delta] = part.split(":").map((s) => s?.trim());
      return {
        name: name || "Standard",
        price_delta: Number(delta || 0) || 0,
      };
    });
}

function formatVariantsText(variants) {
  if (!Array.isArray(variants) || variants.length === 0) {
    return "ຮ້ອນ:0,ເຢັນ:3000,ປັ່ນ:5000";
  }
  return variants
    .map((v) => `${v.name}:${Number(v.price_delta ?? v.price_delta_lak ?? 0)}`)
    .join(",");
}

function isItemSoldOut(item) {
  if (typeof item?.is_available === "boolean") return !item.is_available;
  return Boolean(item?.is_sold_out ?? item?.sold_out ?? false);
}

export default function MenuAdminPage() {
  const [items, setItems] = useState([]);
  const [categoryRows, setCategoryRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("all");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [categoryName, setCategoryName] = useState("");
  const [editingCatId, setEditingCatId] = useState(null);
  const [editingCatName, setEditingCatName] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    category: "ກາເຟ",
    name: "",
    base_price: "",
    variantsText: "ຮ້ອນ:0,ເຢັນ:3000,ປັ່ນ:5000",
    image_url: "",
  });

  async function loadMenu() {
    setLoading(true);
    setError("");
    try {
      const [menuRes, catRes] = await Promise.allSettled([
        api.get("/menu"),
        api.get("/menu/categories"),
      ]);
      const menuList =
        menuRes.status === "fulfilled" && Array.isArray(menuRes.value.data)
          ? menuRes.value.data
          : [];
      setItems(menuList);

      const rawCats =
        catRes.status === "fulfilled" && Array.isArray(catRes.value.data)
          ? catRes.value.data
          : [];
      const normalized = rawCats
        .map((c, idx) =>
          typeof c === "string"
            ? { id: null, name: c, sort_order: idx }
            : { id: c.id ?? null, name: c.name, sort_order: c.sort_order ?? idx }
        )
        .filter((c) => c.name);
      setCategoryRows(normalized);
    } catch {
      setError("Failed to load menu items");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMenu();
  }, []);

  const categoryNames = useMemo(() => {
    const fromApi = categoryRows.map((c) => c.name);
    const fromItems = items
      .map((i) => i.category_name || i.category)
      .filter(Boolean);
    return [...new Set([...fromApi, ...fromItems])];
  }, [categoryRows, items]);

  const activeCategoryObj = useMemo(
    () => categoryRows.find((c) => c.name === categoryFilter) || null,
    [categoryRows, categoryFilter]
  );

  function openCreateModal() {
    setEditingItem(null);
    setForm({
      category: categoryNames[0] || "ກາເຟ",
      name: "",
      base_price: "",
      variantsText: "ຮ້ອນ:0,ເຢັນ:3000,ປັ່ນ:5000",
      image_url: "",
    });
    setModalOpen(true);
  }

  function openEditModal(item) {
    setEditingItem(item);
    setForm({
      category: item.category_name || item.category || categoryNames[0] || "ກາເຟ",
      name: item.name || "",
      base_price: String(item.base_price ?? item.price_lak ?? ""),
      variantsText: formatVariantsText(item.variants),
      image_url: item.image_url || "",
    });
    setModalOpen(true);
  }

  async function handleAddCategory(e) {
    e.preventDefault();
    const trimmed = categoryName.trim();
    if (!trimmed) return;
    setError("");
    setNotice("");
    try {
      await api.post("/menu/categories", {
        name: trimmed,
        sort_order: categoryRows.length,
      });
      setCategoryName("");
      setNotice(`Category "${trimmed}" added`);
      await loadMenu();
    } catch (err) {
      setError(err?.response?.data?.detail || "Could not create category");
    }
  }

  function startEditCategory() {
    if (!activeCategoryObj?.id) return;
    setEditingCatId(activeCategoryObj.id);
    setEditingCatName(activeCategoryObj.name);
  }

  async function handleSaveCategoryEdit(e) {
    e.preventDefault();
    if (!editingCatId) return;
    const trimmed = editingCatName.trim();
    if (!trimmed) return;
    setError("");
    setNotice("");
    try {
      await api.patch(`/menu/categories/${editingCatId}`, {
        name: trimmed,
        sort_order: activeCategoryObj?.sort_order ?? 0,
      });
      setEditingCatId(null);
      setEditingCatName("");
      setCategoryFilter(trimmed);
      setNotice(`Updated category to "${trimmed}"`);
      await loadMenu();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to update category");
    }
  }

  async function handleDeleteCategory() {
    if (!activeCategoryObj?.id) return;
    if (!window.confirm(`Delete category "${activeCategoryObj.name}"?`)) return;
    setError("");
    setNotice("");
    try {
      await api.delete(`/menu/categories/${activeCategoryObj.id}`);
      setCategoryFilter("All");
      setNotice(`Deleted category "${activeCategoryObj.name}"`);
      await loadMenu();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to delete category");
    }
  }

  async function handleSaveItem(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    const catName = form.category.trim() || categoryNames[0] || "ກາເຟ";
    const matchedCat = categoryRows.find(
      (c) => c.name.toLowerCase() === catName.toLowerCase()
    );
    const payload = {
      category_id: matchedCat?.id,
      category: catName,
      name: form.name.trim(),
      base_price: Number(form.base_price || 0),
      image_url: form.image_url.trim() || null,
      variants: parseVariantsText(form.variantsText),
    };
    try {
      if (editingItem?.id) {
        await api.put(`/menu/${editingItem.id}`, payload);
        setNotice(`Updated "${payload.name}"`);
      } else {
        await api.post("/menu", payload);
        setNotice(`Created "${payload.name}"`);
      }
      setModalOpen(false);
      await loadMenu();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to save menu item");
    }
  }

  async function handleToggleSoldOut(item) {
    setError("");
    setNotice("");
    const currentlySoldOut = isItemSoldOut(item);
    const nextAvailable = currentlySoldOut;
    try {
      await api.put(`/menu/${item.id}`, {
        is_available: nextAvailable,
        image_url: item.image_url ?? null,
      });
      setNotice(
        `${item.name} marked as ${nextAvailable ? "Available" : "Sold Out"}`
      );
      await loadMenu();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to update status");
    }
  }

  async function handleDeleteItem(item) {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    setError("");
    setNotice("");
    try {
      await api.delete(`/menu/${item.id}`);
      setNotice(`Deleted "${item.name}"`);
      await loadMenu();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to delete item");
    }
  }

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const soldOut = isItemSoldOut(item);
      const catLabel = item.category_name || item.category || "Drink";
      const catOk = categoryFilter === "All" || catLabel === categoryFilter;
      const statusOk =
        statusFilter === "all" ||
        (statusFilter === "available" && !soldOut) ||
        (statusFilter === "sold_out" && soldOut);
      const qOk =
        !q ||
        item.name?.toLowerCase().includes(q) ||
        catLabel.toLowerCase().includes(q);
      return catOk && statusOk && qOk;
    });
  }, [items, search, categoryFilter, statusFilter]);

  const stats = useMemo(() => {
    const total = items.length;
    const soldOut = items.filter(isItemSoldOut).length;
    return { total, available: total - soldOut, soldOut };
  }, [items]);

  return (
    <>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#1e1916]">Menu Admin</h1>
            <p className="text-sm text-[#6c6259]">
              Manage categories, pricing, variants, and availability
            </p>
          </div>
          <Button onClick={openCreateModal} className="rounded-full">
            <Plus className="mr-1.5 h-4 w-4" />
            Add Menu Item
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card className="p-4">
            <div className="text-xs font-medium text-[#6c6259]">Total Items</div>
            <div className="mt-1 text-2xl font-bold tabular-nums">
              {stats.total}
            </div>
          </Card>
          <Card className="p-4">
            <div className="text-xs font-medium text-[#6c6259]">Available</div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-[#1f7a4d]">
              {stats.available}
            </div>
          </Card>
          <Card className="p-4">
            <div className="text-xs font-medium text-[#6c6259]">Sold Out</div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-[#b42318]">
              {stats.soldOut}
            </div>
          </Card>
        </div>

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

        <Card className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#9b9086]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search menu item..."
                className="rounded-full pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: "all", label: "All" },
                { key: "available", label: "Available" },
                { key: "sold_out", label: "Sold Out" },
              ].map((s) => (
                <Button
                  key={s.key}
                  size="sm"
                  variant={statusFilter === s.key ? "active" : "outline"}
                  className="rounded-full"
                  onClick={() => setStatusFilter(s.key)}
                >
                  {s.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#efe9e1] pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {["All", ...categoryNames].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    setEditingCatId(null);
                  }}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold transition",
                    categoryFilter === cat
                      ? "bg-[#6b3f26] text-white"
                      : "bg-[#f6f3ee] text-[#6c6259] hover:bg-[#ebe4da]"
                  )}
                >
                  {cat}
                </button>
              ))}

              {activeCategoryObj?.id && editingCatId !== activeCategoryObj.id && (
                <div className="ml-1 flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 rounded-full px-2.5 text-xs"
                    onClick={startEditCategory}
                  >
                    <Pencil className="mr-1 h-3 w-3" />
                    Rename
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 rounded-full px-2.5 text-xs text-[#b42318] hover:bg-[#fef3f2]"
                    onClick={handleDeleteCategory}
                  >
                    <Trash2 className="mr-1 h-3 w-3" />
                    Delete
                  </Button>
                </div>
              )}

              {editingCatId && (
                <form
                  onSubmit={handleSaveCategoryEdit}
                  className="ml-1 flex items-center gap-1.5"
                >
                  <Input
                    value={editingCatName}
                    onChange={(e) => setEditingCatName(e.target.value)}
                    className="h-8 w-36 rounded-full text-xs"
                  />
                  <Button type="submit" size="sm" className="h-8 rounded-full">
                    Save
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 rounded-full"
                    onClick={() => setEditingCatId(null)}
                  >
                    Cancel
                  </Button>
                </form>
              )}
            </div>

            <form
              onSubmit={handleAddCategory}
              className="flex items-center gap-2"
            >
              <Input
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="New category..."
                className="h-9 w-44 rounded-full text-xs"
              />
              <Button
                type="submit"
                size="sm"
                variant="outline"
                className="rounded-full"
              >
                <FolderPlus className="mr-1.5 h-3.5 w-3.5" />
                Add
              </Button>
            </form>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#efe9e1] bg-[#fbf9f6] text-xs font-semibold uppercase text-[#6c6259]">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Base Price</th>
                  <th className="px-4 py-3">Variants</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe9e1]">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-[#6c6259]"
                    >
                      Loading menu...
                    </td>
                  </tr>
                ) : filteredItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-[#6c6259]"
                    >
                      No menu items match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => {
                    const soldOut = isItemSoldOut(item);
                    const price = item.base_price ?? item.price_lak ?? 0;
                    const catLabel = item.category_name || item.category || "Drink";
                    return (
                      <tr key={item.id} className="hover:bg-[#fbf9f6]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#efe9e1] bg-[#f6f3ee] text-[#6b3f26]">
                              <Coffee className="h-4 w-4" />
                            </div>
                            <span className="font-semibold text-[#1e1916]">
                              {item.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#6c6259]">{catLabel}</td>
                        <td className="px-4 py-3 font-semibold tabular-nums">
                          {formatLak(price)}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#6c6259]">
                          {(item.variants || [])
                            .map(
                              (v) =>
                                `${v.name} (+${Number(
                                  v.price_delta ?? 0
                                ).toLocaleString()})`
                            )
                            .join(", ") || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={soldOut ? "danger" : "success"}>
                            {soldOut ? "Sold Out" : "Available"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditModal(item)}
                            >
                              <Pencil className="mr-1 h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleToggleSoldOut(item)}
                            >
                              {soldOut ? "Restock" : "Sold Out"}
                            </Button>
                            <Button
                              size="icon"
                              variant="outline"
                              aria-label={`Delete ${item.name}`}
                              onClick={() => handleDeleteItem(item)}
                              className="text-[#b42318] hover:bg-[#fef3f2]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <MenuItemModal
        open={modalOpen}
        editingItem={editingItem}
        categories={categoryNames}
        form={form}
        onChangeForm={setForm}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveItem}
      />
    </>
  );
}
