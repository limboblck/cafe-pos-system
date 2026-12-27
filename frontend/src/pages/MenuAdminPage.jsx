import { useEffect, useMemo, useState } from "react";
import {
  Coffee,
  FolderPlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import AppShell from "../components/AppShell";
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
    return "Hot:0,Iced:3000,Frappe:5000";
  }
  return variants
    .map((v) => `${v.name}:${Number(v.price_delta ?? v.price_delta_lak ?? 0)}`)
    .join(",");
}

export default function MenuAdminPage({ user, onLogout, onSwitchPage }) {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("all");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [categoryName, setCategoryName] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    category: "Coffee",
    name: "",
    base_price: "",
    variantsText: "Hot:0,Iced:3000,Frappe:5000",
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
      const menuList = menuRes.status === "fulfilled" && Array.isArray(menuRes.value.data)
        ? menuRes.value.data
        : [];
      setItems(menuList);

      const apiCats =
        catRes.status === "fulfilled" && Array.isArray(catRes.value.data)
          ? catRes.value.data.map((c) => (typeof c === "string" ? c : c.name)).filter(Boolean)
          : [];
      const derivedCats = [...new Set(menuList.map((i) => i.category).filter(Boolean))];
      const merged = [...new Set(["Coffee", "Tea", "Drink", ...apiCats, ...derivedCats])];
      setCategories(merged);
    } catch {
      setError("Failed to load menu items");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMenu();
  }, []);

  function openCreateModal() {
    setEditingItem(null);
    setForm({
      category: categories[0] || "Coffee",
      name: "",
      base_price: "",
      variantsText: "Hot:0,Iced:3000,Frappe:5000",
      image_url: "",
    });
    setModalOpen(true);
  }

  function openEditModal(item) {
    setEditingItem(item);
    setForm({
      category: item.category || "Coffee",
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
      await api.post("/menu/categories", { name: trimmed });
      setCategories((prev) => [...new Set([...prev, trimmed])]);
      setCategoryName("");
      setNotice(`Category "${trimmed}" added`);
    } catch (err) {
      setError(err?.response?.data?.detail || "Could not create category");
    }
  }

  async function handleSaveItem(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    const payload = {
      category: form.category.trim() || "Coffee",
      name: form.name.trim(),
      base_price: Number(form.base_price || 0),
      image_url: form.image_url.trim() || null,
      variants: parseVariantsText(form.variantsText),
    };
    try {
      if (editingItem?.id) {
        await api.put(`/menu/items/${editingItem.id}`, payload);
        setNotice(`Updated "${payload.name}"`);
      } else {
        await api.post("/menu/items", payload);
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
    const nextSoldOut = !(item.is_sold_out ?? item.sold_out ?? false);
    try {
      await api.patch(`/menu/items/${item.id}`, { is_sold_out: nextSoldOut });
      setNotice(`${item.name} marked as ${nextSoldOut ? "Sold Out" : "Available"}`);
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
      await api.delete(`/menu/items/${item.id}`);
      setNotice(`Deleted "${item.name}"`);
      await loadMenu();
    } catch (err) {
      setError(err?.response?.data?.detail || "Failed to delete item");
    }
  }

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const soldOut = Boolean(item.is_sold_out ?? item.sold_out ?? false);
      const catOk = categoryFilter === "All" || (item.category || "Drink") === categoryFilter;
      const statusOk =
        statusFilter === "all" ||
        (statusFilter === "available" && !soldOut) ||
        (statusFilter === "sold_out" && soldOut);
      const qOk =
        !q ||
        item.name?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q);
      return catOk && statusOk && qOk;
    });
  }, [items, search, categoryFilter, statusFilter]);

  const stats = useMemo(() => {
    const total = items.length;
    const soldOut = items.filter((i) => Boolean(i.is_sold_out ?? i.sold_out)).length;
    return { total, available: total - soldOut, soldOut };
  }, [items]);

  return (
    <AppShell
      user={user}
      activePage="menu-admin"
      onSwitchPage={onSwitchPage}
      onLogout={onLogout}
      title="Menu Admin"
      subtitle="Manage categories, pricing, variants, and availability"
      actions={
        <>
          <Button variant="outline" size="sm" onClick={() => onSwitchPage?.("pos")}>
            Open POS
          </Button>
          <Button size="sm" onClick={openCreateModal}>
            <Plus className="mr-1.5 h-4 w-4" />
            Add Menu Item
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card className="p-4">
            <div className="text-xs font-medium text-[#6c6259]">Total Items</div>
            <div className="mt-1 text-2xl font-bold tabular-nums">{stats.total}</div>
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

        <Card className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#9b9086]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search menu item..."
                className="pl-9 rounded-full"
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
            <div className="flex flex-wrap gap-1.5">
              {["All", ...categories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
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
            </div>

            <form onSubmit={handleAddCategory} className="flex items-center gap-2">
              <Input
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="New category..."
                className="h-9 w-44 rounded-full text-xs"
              />
              <Button type="submit" size="sm" variant="outline" className="rounded-full">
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
                    <td colSpan={6} className="px-4 py-8 text-center text-[#6c6259]">
                      Loading menu...
                    </td>
                  </tr>
                ) : filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#6c6259]">
                      No menu items match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => {
                    const soldOut = Boolean(item.is_sold_out ?? item.sold_out ?? false);
                    const price = item.base_price ?? item.price_lak ?? 0;
                    return (
                      <tr key={item.id} className="hover:bg-[#fbf9f6]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#efe9e1] bg-[#f6f3ee] text-[#6b3f26]">
                              <Coffee className="h-4 w-4" />
                            </div>
                            <span className="font-semibold text-[#1e1916]">{item.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#6c6259]">{item.category || "Drink"}</td>
                        <td className="px-4 py-3 font-semibold tabular-nums">
                          {formatLak(price)}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#6c6259]">
                          {(item.variants || [])
                            .map((v) => `${v.name} (+${Number(v.price_delta ?? 0).toLocaleString()})`)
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
        categories={categories}
        form={form}
        onChangeForm={setForm}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveItem}
      />
    </AppShell>
  );
}
