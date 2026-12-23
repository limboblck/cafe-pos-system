import { useEffect, useState } from "react";
import api from "../api/client";

export default function MenuAdminPage({ user, onLogout, onSwitchPage }) {
  const [categories, setCategories] = useState([]);
  const [menu, setMenu] = useState([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [variantsText, setVariantsText] = useState("Hot:0,Iced:3000,Frappe:5000");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadData() {
    setError("");
    try {
      const [catsRes, menuRes] = await Promise.all([
        api.get("/categories"),
        api.get("/menu"),
      ]);
      setCategories(catsRes.data);
      setMenu(menuRes.data);
      if (catsRes.data.length && !categoryId) {
        setCategoryId(String(catsRes.data[0].id));
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load menu");
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleAddCategory(e) {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setError("");
    setMessage("");
    try {
      const { data } = await api.post("/categories", {
        name: newCategoryName.trim(),
        sort_order: categories.length + 1,
      });
      setNewCategoryName("");
      setCategoryId(String(data.id));
      setMessage(`Category "${data.name}" added`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to add category");
    }
  }

  async function handleAddMenu(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    const variants = variantsText
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const [vName, vDelta] = part.split(":");
        return {
          name: (vName || "Standard").trim(),
          price_delta: Number(vDelta || 0),
        };
      });

    try {
      const { data } = await api.post("/menu", {
        category_id: Number(categoryId),
        name: name.trim(),
        base_price: Number(basePrice),
        is_available: true,
        variants,
      });
      setName("");
      setBasePrice("");
      setMessage(`Menu "${data.name}" added`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to add menu item");
    }
  }

  async function toggleAvailable(item) {
    setError("");
    try {
      await api.put(`/menu/${item.id}`, { is_available: !item.is_available });
      loadData();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to update menu item");
    }
  }

  return (
    <div style={{ padding: 16, fontFamily: "sans-serif", maxWidth: 980, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Menu Admin - {user.full_name}</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => onSwitchPage("pos")}>POS</button>
          <button onClick={() => onSwitchPage("barista")}>Barista Queue</button>
          {user.role === "admin" && (<button onClick={() => onSwitchPage("reports")}>Reports</button>)}
          {user.role === "admin" && (<button onClick={() => onSwitchPage("users")}>Users</button>)}
          <button onClick={() => onSwitchPage("orders")}>Orders</button>
          <button onClick={() => onSwitchPage("shifts")}>Shifts</button>
          <button onClick={() => onSwitchPage("settings")}>Settings</button>
          <button onClick={onLogout}>Logout</button>
        </div>
      </div>

      {message && <div style={{ color: "green", marginBottom: 10 }}>{message}</div>}
      {error && <div style={{ color: "crimson", marginBottom: 10 }}>{error}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
        <form onSubmit={handleAddCategory} style={{ border: "1px solid #ccc", borderRadius: 8, padding: 12 }}>
          <h3 style={{ marginTop: 0 }}>Add Category</h3>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="e.g. Matcha, Smoothie"
              required
              style={{ flex: 1, padding: 8 }}
            />
            <button type="submit">Add</button>
          </div>
        </form>

        <form onSubmit={handleAddMenu} style={{ border: "1px solid #ccc", borderRadius: 8, padding: 12 }}>
          <h3 style={{ marginTop: 0 }}>Add Menu Item</h3>
          <div style={{ display: "grid", gap: 8 }}>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} style={{ padding: 8 }}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Item name (e.g. Iced Matcha Latte)"
              required
              style={{ padding: 8 }}
            />
            <input
              type="number"
              value={basePrice}
              onChange={(e) => setBasePrice(e.target.value)}
              placeholder="Base price (LAK)"
              required
              style={{ padding: 8 }}
            />
            <input
              value={variantsText}
              onChange={(e) => setVariantsText(e.target.value)}
              placeholder="Variants: Hot:0,Iced:3000"
              style={{ padding: 8 }}
            />
            <button type="submit">Save Menu Item</button>
          </div>
        </form>
      </div>

      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ borderBottom: "2px solid #ccc", textAlign: "left" }}>
            <th style={{ padding: 8 }}>Name</th>
            <th style={{ padding: 8 }}>Base Price</th>
            <th style={{ padding: 8 }}>Variants</th>
            <th style={{ padding: 8 }}>Status</th>
            <th style={{ padding: 8 }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {menu.map((item) => (
            <tr key={item.id} style={{ borderBottom: "1px solid #eee" }}>
              <td style={{ padding: 8 }}>{item.name}</td>
              <td style={{ padding: 8 }}>{Number(item.base_price).toLocaleString()} LAK</td>
              <td style={{ padding: 8 }}>
                {item.variants?.map((v) => `${v.name} (+${Number(v.price_delta).toLocaleString()})`).join(", ") || "-"}
              </td>
              <td style={{ padding: 8 }}>{item.is_available ? "Available" : "Sold Out"}</td>
              <td style={{ padding: 8 }}>
                <button onClick={() => toggleAvailable(item)}>
                  {item.is_available ? "Mark Sold Out" : "Enable"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
