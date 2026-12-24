export default function AppShell({
  title,
  subtitle,
  user,
  activePage,
  onSwitchPage,
  onLogout,
  children,
}) {
  const navItems = [
    { key: "pos", label: "POS" },
    { key: "barista", label: "Barista Queue" },
    { key: "menu-admin", label: "Menu Admin" },
    { key: "orders", label: "Orders" },
    { key: "shifts", label: "Shifts" },
    { key: "reports", label: "Reports" },
  ];

  if (user?.role === "admin") {
    navItems.push({ key: "users", label: "Users" });
  }
  navItems.push({ key: "settings", label: "Settings" });

  return (
    <div className="cafe-shell">
      <header className="cafe-topbar no-print">
        <div className="cafe-topbar-inner">
          <div className="cafe-brand">
            <div className="cafe-brand-badge">C</div>
            <div>
              <h1 className="cafe-title">{title}</h1>
              <p className="cafe-subtitle">
                {subtitle || `${user?.full_name || "Staff"} • ${user?.role || ""}`}
              </p>
            </div>
          </div>

          <nav className="cafe-nav" aria-label="Main navigation">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onSwitchPage?.(item.key)}
                className={`cafe-btn ${activePage === item.key ? "cafe-btn-active" : ""}`}
              >
                {item.label}
              </button>
            ))}
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="cafe-btn cafe-btn-danger"
              >
                Logout
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="cafe-main">{children}</main>
    </div>
  );
}
