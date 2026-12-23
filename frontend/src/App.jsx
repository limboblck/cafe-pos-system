import { useEffect, useState } from "react";
import api from "./api/client";
import LoginPage from "./pages/LoginPage";
import POSPage from "./pages/POSPage";
import BaristaPage from "./pages/BaristaPage";
import MenuAdminPage from "./pages/MenuAdminPage";
import ReportsPage from "./pages/ReportsPage";
import UsersPage from "./pages/UsersPage";
import OrdersPage from "./pages/OrdersPage";
import ShiftsPage from "./pages/ShiftsPage";
import SettingsPage from "./pages/SettingsPage";

export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("pos");

  useEffect(() => {
    const token = localStorage.getItem("cafe_token");
    if (!token) return;
    api.get("/auth/me").then((res) => setUser(res.data)).catch(() => {
      localStorage.removeItem("cafe_token");
    });
  }, []);

  function handleLogout() {
    localStorage.removeItem("cafe_token");
    setUser(null);
    setPage("pos");
  }

  if (!user) return <LoginPage onLogin={setUser} />;
  if (page === "barista") {
    return <BaristaPage user={user} onLogout={handleLogout} onSwitchPage={setPage} />;
  }
  if (page === "menu-admin") {
    return <MenuAdminPage user={user} onLogout={handleLogout} onSwitchPage={setPage} />;
  }
  if (page === "reports") {
    return <ReportsPage user={user} onLogout={handleLogout} onSwitchPage={setPage} />;
  }
  if (page === "users") {
    return <UsersPage user={user} onLogout={handleLogout} onSwitchPage={setPage} />;
  }
  if (page === "orders") {
    return <OrdersPage user={user} onLogout={handleLogout} onSwitchPage={setPage} />;
  }
  if (page === "shifts") {
    return <ShiftsPage user={user} onLogout={handleLogout} onSwitchPage={setPage} />;
  }
  if (page === "settings") {
    return <SettingsPage user={user} onLogout={handleLogout} onSwitchPage={setPage} />;
  }
  return <POSPage user={user} onLogout={handleLogout} onSwitchPage={setPage} />;
}
