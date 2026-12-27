import { useEffect, useMemo, useState } from "react";
import api from "../api/client";

const ROLE_OPTIONS = ["admin", "cashier", "barista"];

const ROLE_BADGE = {
  admin: "bg-[#6b3f26] text-[#fbf9f6]",
  cashier: "bg-[#f6f1ea] text-[#1e1916] border border-[#e5dccf]",
  barista: "bg-[#f6f1ea] text-[#5c493e] border border-[#e5dccf]",
};

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [form, setForm] = useState({
    username: "",
    full_name: "",
    password: "",
    role: "cashier",
  });
  const [resetPasswords, setResetPasswords] = useState({});

  const loadUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/users");
      const list = Array.isArray(res.data) ? res.data : res.data?.items || [];
      setUsers(list);
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter(
      (u) => u.is_active !== false && String(u.status || "active").toLowerCase() !== "disabled"
    ).length;
    const admins = users.filter((u) => String(u.role || "").toLowerCase() === "admin").length;
    const staff = Math.max(0, total - admins);
    return { total, active, admins, staff };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const role = String(u.role || "").toLowerCase();
      const isActive = u.is_active !== false && String(u.status || "active").toLowerCase() !== "disabled";
      if (roleFilter !== "all" && role !== roleFilter) return false;
      if (statusFilter === "active" && !isActive) return false;
      if (statusFilter === "disabled" && isActive) return false;
      if (!q) return true;
      return (
        String(u.username || "").toLowerCase().includes(q) ||
        String(u.full_name || "").toLowerCase().includes(q) ||
        role.includes(q)
      );
    });
  }, [users, search, roleFilter, statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    if (!form.username.trim() || form.password.length < 6) {
      setError("ກະລຸນາປ້ອນ username/email ແລະ ລະຫັດຜ່ານຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ");
      return;
    }
    setSaving(true);
    try {
      await api.post("/users", {
        username: form.username.trim(),
        full_name: form.full_name.trim() || form.username.trim(),
        password: form.password,
        role: form.role,
      });
      setForm({ username: "", full_name: "", password: "", role: "cashier" });
      setNotice("ສ້າງບັນຊີພະນັກງານສຳເລັດ");
      await loadUsers();
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || "Cannot create user");
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (userId, role) => {
    setError("");
    setNotice("");
    try {
      await api.patch(`/users/${userId}`, { role });
      setNotice("ອັບເດດ Role ສຳເລັດ");
      await loadUsers();
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || "Cannot update role");
    }
  };

  const handleToggleActive = async (u) => {
    const isActive = u.is_active !== false && String(u.status || "active").toLowerCase() !== "disabled";
    const nextActive = !isActive;
    if (!nextActive && !window.confirm(`ຢືນຢັນປິດການໃຊ້ງານ ${u.username}?`)) return;
    setError("");
    setNotice("");
    try {
      await api.patch(`/users/${u.id}`, { is_active: nextActive });
      setNotice(nextActive ? "ເປີດໃຊ້ງານບັນຊີແລ້ວ" : "ປິດການໃຊ້ງານບັນຊີແລ້ວ");
      await loadUsers();
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || "Cannot change status");
    }
  };

  const handleResetPassword = async (u) => {
    const nextPwd = (resetPasswords[u.id] || "").trim();
    if (nextPwd.length < 6) {
      setError("ລະຫັດຜ່ານໃໝ່ຕ້ອງມີຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ");
      return;
    }
    setError("");
    setNotice("");
    try {
      await api.patch(`/users/${u.id}`, { password: nextPwd });
      setResetPasswords((prev) => ({ ...prev, [u.id]: "" }));
      setNotice(`ຣີເຊັດລະຫັດຜ່ານໃຫ້ ${u.username} ສຳເລັດ`);
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || "Cannot reset password");
    }
  };

  return (
    <div className="min-h-screen bg-[#fbf9f6] text-[#1e1916] p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-[#e9dfd3] rounded-2xl p-5 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">ຈັດການຜູ້ໃຊ້ &amp; ພະນັກງານ</h1>
          <p className="text-sm text-[#6d5b50]">Staff &amp; Users — ກຳນົດສິດເຂົ້າໃຊ້ POS, Barista ແລະ Admin</p>
        </div>
        <button
          type="button"
          onClick={loadUsers}
          disabled={loading}
          className="px-4 py-2 rounded-xl border border-[#d8cbbd] bg-[#fbf9f6] hover:bg-[#efe9e1] text-sm font-medium transition"
        >
          {loading ? "ກຳລັງໂຫຼດ..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#6b3f26] text-[#fbf9f6] p-4">
          <div className="text-xs opacity-80">ຜູ້ໃຊ້ທັງໝົດ</div>
          <div className="text-2xl font-bold mt-1">{stats.total}</div>
        </div>
        <div className="rounded-2xl bg-white border border-[#e9dfd3] p-4">
          <div className="text-xs text-[#6d5b50]">Active</div>
          <div className="text-2xl font-bold mt-1">{stats.active}</div>
        </div>
        <div className="rounded-2xl bg-white border border-[#e9dfd3] p-4">
          <div className="text-xs text-[#6d5b50]">Admins</div>
          <div className="text-2xl font-bold mt-1">{stats.admins}</div>
        </div>
        <div className="rounded-2xl bg-white border border-[#e9dfd3] p-4">
          <div className="text-xs text-[#6d5b50]">Staff (POS/Barista)</div>
          <div className="text-2xl font-bold mt-1">{stats.staff}</div>
        </div>
      </div>

      <form
        onSubmit={handleCreate}
        className="bg-white border border-[#e9dfd3] rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
      >
        <div className="md:col-span-1">
          <label className="block text-xs font-medium text-[#6d5b50] mb-1">Username / Email</label>
          <input
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            placeholder="barista@cafe.local"
            className="w-full rounded-xl border border-[#dfd4c7] bg-[#fbf9f6] px-3 py-2 text-sm focus:outline-none focus:border-[#6b3f26]"
          />
        </div>
        <div className="md:col-span-1">
          <label className="block text-xs font-medium text-[#6d5b50] mb-1">Full Name</label>
          <input
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            placeholder="ຊື່ພະນັກງານ"
            className="w-full rounded-xl border border-[#dfd4c7] bg-[#fbf9f6] px-3 py-2 text-sm focus:outline-none focus:border-[#6b3f26]"
          />
        </div>
        <div className="md:col-span-1">
          <label className="block text-xs font-medium text-[#6d5b50] mb-1">Password (min 6)</label>
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="••••••"
            className="w-full rounded-xl border border-[#dfd4c7] bg-[#fbf9f6] px-3 py-2 text-sm focus:outline-none focus:border-[#6b3f26]"
          />
        </div>
        <div className="md:col-span-1">
          <label className="block text-xs font-medium text-[#6d5b50] mb-1">Role</label>
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="w-full rounded-xl border border-[#dfd4c7] bg-[#fbf9f6] px-3 py-2 text-sm focus:outline-none focus:border-[#6b3f26]"
          >
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="h-[38px] rounded-xl bg-[#6b3f26] hover:bg-[#56311d] text-[#fbf9f6] text-sm font-semibold transition disabled:opacity-50"
        >
          {saving ? "ກຳລັງສ້າງ..." : "Create User"}
        </button>
      </form>

      <div className="bg-white border border-[#e9dfd3] rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-[#efe9e1] flex flex-wrap items-center gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ຄົ້ນຫາ username ຫຼື ຊື່..."
            className="flex-1 min-w-[220px] rounded-xl border border-[#dfd4c7] bg-[#fbf9f6] px-3 py-2 text-sm"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-[#dfd4c7] bg-[#fbf9f6] px-3 py-2 text-sm"
          >
            <option value="all">All Roles</option>
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[#dfd4c7] bg-[#fbf9f6] px-3 py-2 text-sm"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#fbf9f6] text-[#6d5b50] text-left border-b border-[#efe9e1]">
              <tr>
                <th className="py-3 px-4 font-semibold">User</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Reset Password</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f3ece3]">
              {filteredUsers.map((u) => {
                const role = String(u.role || "cashier").toLowerCase();
                const isActive = u.is_active !== false && String(u.status || "active").toLowerCase() !== "disabled";
                const initials = (u.full_name || u.username || "U").slice(0, 2).toUpperCase();
                return (
                  <tr key={u.id} className="hover:bg-[#fdfbf8]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#efe9e1] text-[#6b3f26] font-bold flex items-center justify-center text-xs">
                          {initials}
                        </div>
                        <div>
                          <div className="font-semibold">{u.full_name || u.username}</div>
                          <div className="text-xs text-[#7a685d]">{u.username}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${ROLE_BADGE[role] || ROLE_BADGE.cashier}`}>
                          {role}
                        </span>
                        <select
                          value={role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="rounded-lg border border-[#dfd4c7] bg-[#fbf9f6] px-2 py-1 text-xs"
                        >
                          {ROLE_OPTIONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          isActive ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-stone-100 text-stone-600"
                        }`}
                      >
                        {isActive ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <input
                          type="password"
                          value={resetPasswords[u.id] || ""}
                          onChange={(e) => setResetPasswords((prev) => ({ ...prev, [u.id]: e.target.value }))}
                          placeholder="New password"
                          className="w-36 rounded-lg border border-[#dfd4c7] bg-[#fbf9f6] px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleResetPassword(u)}
                          className="px-3 py-1.5 rounded-lg border border-[#d8cbbd] hover:bg-[#efe9e1] text-xs font-medium"
                        >
                          Reset
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(u)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                          isActive
                            ? "border-red-200 text-red-700 hover:bg-red-50"
                            : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                        }`}
                      >
                        {isActive ? "Disable" : "Enable"}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-[#7a685d]">
                    ບໍ່ພົບຜູ້ໃຊ້ຕາມເງື່ອນໄຂທີ່ເລືອກ
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
