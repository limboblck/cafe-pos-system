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
import AppShell from "./components/AppShell";

const ADMIN_ONLY_PAGES = new Set(["menu-admin", "reports", "users", "settings"]);

function defaultPageForUser(currentUser) {
  const role = String(currentUser?.role || "").toLowerCase();
  if (role === "admin") return "reports";
  if (role === "barista") return "barista";
  return "pos";
}

function sanitizePageForUser(currentUser, targetPage) {
  const role = String(currentUser?.role || "").toLowerCase();
  const normalized = String(targetPage || "").toLowerCase();

  if (!normalized) return defaultPageForUser(currentUser);
  if (role !== "admin" && ADMIN_ONLY_PAGES.has(normalized)) {
    return defaultPageForUser(currentUser);
  }
  if (role === "barista" && normalized === "pos") {
    return "barista";
  }
  return normalized;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("pos");

  useEffect(() => {
    const token = localStorage.getItem("cafe_token");
    if (!token) return;
    api
      .get("/auth/me")
      .then((res) => {
        setUser(res.data);
        setPage(defaultPageForUser(res.data));
      })
      .catch(() => {
        localStorage.removeItem("cafe_token");
      });
  }, []);

  function handleLogin(nextUser) {
    setUser(nextUser);
    setPage(defaultPageForUser(nextUser));
  }

  function handleLogout() {
    localStorage.removeItem("cafe_token");
    setUser(null);
    setPage("pos");
  }

  function handleSwitchPage(nextPage) {
    setPage(sanitizePageForUser(user, nextPage));
  }

  if (!user) return <LoginPage onLogin={handleLogin} />;

  const safePage = sanitizePageForUser(user, page);

  const commonProps = {
    user,
    onLogout: handleLogout,
    onSwitchPage: handleSwitchPage,
  };

  const pageMap = {
    pos: POSPage,
    barista: BaristaPage,
    "menu-admin": MenuAdminPage,
    reports: ReportsPage,
    users: UsersPage,
    orders: OrdersPage,
    shifts: ShiftsPage,
    settings: SettingsPage,
  };

  const titles = {
    pos: "POS",
    barista: "Barista Queue",
    "menu-admin": "Menu Admin",
    reports: "Reports",
    users: "Users",
    orders: "Orders",
    shifts: "Shifts",
    settings: "Settings",
  };

  const CurrentPage = pageMap[safePage] || POSPage;

  return (
    <AppShell
      user={user}
      activePage={safePage}
      onSwitchPage={handleSwitchPage}
      onLogout={handleLogout}
      title={titles[safePage] || "Cafe POS"}
    >
      <CurrentPage {...commonProps} />
    </AppShell>
  );
}
