import { useEffect, useState } from "react";
import api from "../api/client";

export default function UsersPage({ user, onLogout, onSwitchPage }) {
  const [users, setUsers] = useState([]);
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("cashier");
  const [resetPasswordById, setResetPasswordById] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadUsers() {
    setError("");
    try {
      const { data } = await api.get("/users");
      setUsers(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load users");
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const { data } = await api.post("/users", {
        username: username.trim(),
        full_name: fullName.trim(),
        password,
        role,
      });
      setUsername("");
      setFullName("");
      setPassword("");
      setRole("cashier");
      setMessage(`Created user "${data.username}" (${data.role})`);
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to create user");
    }
  }

  async function handleRoleChange(targetId, nextRole) {
    setError("");
    try {
      await api.patch(`/users/${targetId}`, { role: nextRole });
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to update role");
    }
  }

  async function handleToggleActive(target) {
    setError("");
    try {
      await api.patch(`/users/${target.id}`, { is_active: !target.is_active });
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to update status");
    }
  }

  async function handleResetPassword(targetId) {
    const nextPass = (resetPasswordById[targetId] || "").trim();
    if (nextPass.length < 6) {
      setError("New password must be at least 6 characters");
      return;
    }
    setError("");
    setMessage("");
    try {
      await api.patch(`/users/${targetId}`, { password: nextPass });
      setResetPasswordById((prev) => ({ ...prev, [targetId]: "" }));
      setMessage(`Password updated for user #${targetId}`);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to reset password");
    }
  }

  return (
    <div style={{ padding: 16, fontFamily: "sans-serif", maxWidth: 980, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>Staff & Users - {user.full_name}</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => onSwitchPage("pos")}>POS</button>
          <button onClick={() => onSwitchPage("barista")}>Barista Queue</button>
          <button onClick={() => onSwitchPage("menu-admin")}>Menu Admin</button>
          <button onClick={() => onSwitchPage("reports")}>Reports</button>
          <button onClick={() => onSwitchPage("orders")}>Orders</button>
          <button onClick={() => onSwitchPage("shifts")}>Shifts</button>
          <button onClick={() => onSwitchPage("settings")}>Settings</button>
          <button onClick={onLogout}>Logout</button>
        </div>
      </div>

      {message && <div style={{ color: "green", marginBottom: 10 }}>{message}</div>}
      {error && <div style={{ color: "crimson", marginBottom: 10 }}>{error}</div>}

      <form onSubmit={handleCreate} style={{ border: "1px solid #ccc", borderRadius: 8, padding: 14, marginBottom: 20 }}>
        <h3 style={{ marginTop: 0 }}>Add Staff Account</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 8 }}>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username / email"
            required
            style={{ padding: 8 }}
          />
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full name"
            required
            style={{ padding: 8 }}
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6)"
            required
            style={{ padding: 8 }}
          />
          <select value={role} onChange={(e) => setRole(e.target.value)} style={{ padding: 8 }}>
            <option value="cashier">cashier</option>
            <option value="barista">barista</option>
            <option value="admin">admin</option>
          </select>
          <button type="submit">Create User</button>
        </div>
      </form>

      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ borderBottom: "2px solid #ccc", textAlign: "left" }}>
            <th style={{ padding: 8 }}>Username</th>
            <th style={{ padding: 8 }}>Full Name</th>
            <th style={{ padding: 8 }}>Role</th>
            <th style={{ padding: 8 }}>Status</th>
            <th style={{ padding: 8 }}>Reset Password</th>
            <th style={{ padding: 8 }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} style={{ borderBottom: "1px solid #eee" }}>
              <td style={{ padding: 8 }}>{u.username}</td>
              <td style={{ padding: 8 }}>{u.full_name}</td>
              <td style={{ padding: 8 }}>
                <select value={u.role} onChange={(e) => handleRoleChange(u.id, e.target.value)}>
                  <option value="admin">admin</option>
                  <option value="cashier">cashier</option>
                  <option value="barista">barista</option>
                </select>
              </td>
              <td style={{ padding: 8 }}>{u.is_active ? "Active" : "Disabled"}</td>
              <td style={{ padding: 8 }}>
                <div style={{ display: "flex", gap: 6 }}>
                  <input
                    type="password"
                    placeholder="New password"
                    value={resetPasswordById[u.id] || ""}
                    onChange={(e) =>
                      setResetPasswordById((prev) => ({ ...prev, [u.id]: e.target.value }))
                    }
                    style={{ width: 120, padding: 4 }}
                  />
                  <button onClick={() => handleResetPassword(u.id)}>Reset</button>
                </div>
              </td>
              <td style={{ padding: 8 }}>
                <button onClick={() => handleToggleActive(u)} disabled={u.id === user.id}>
                  {u.is_active ? "Disable" : "Enable"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
