export default function AppShell({
  title,
  subtitle,
  user,
  activePage,
  onSwitchPage,
  onLogout,
  actions,
  children,
}) {
  const role = String(user?.role || "").toLowerCase();
  const isAdmin = role === "admin";

  const navGroups = [
    {
      label: "ການດຳເນີນງານ",
      items: [
        ...(role !== "barista" ? [{ key: "pos", label: "ໜ້າຂາຍ (POS)" }] : []),
        { key: "orders", label: "ອໍເດີ" },
        { key: "barista", label: "ຄິວບາຣິສຕາ" },
      ],
    },
    {
      label: "ລາຍການ ແລະ ການເຮັດວຽກ",
      items: [
        ...(isAdmin ? [{ key: "menu-admin", label: "ຈັດການເມນູ" }] : []),
        { key: "shifts", label: "ກະການເຮັດວຽກ" },
      ],
    },
    {
      label: "ການບໍລິຫານ",
      items: [
        ...(isAdmin ? [{ key: "reports", label: "ລາຍງານ" }] : []),
        ...(isAdmin ? [{ key: "users", label: "ຜູ້ໃຊ້ງານ" }] : []),
        ...(isAdmin ? [{ key: "settings", label: "ຕັ້ງຄ່າ" }] : []),
      ],
    },
  ].filter((group) => group.items.length > 0);

  return (
    <div className="cafe-layout">
      <aside className="cafe-sidebar no-print">
        <div className="cafe-sidebar-brand">
          <div className="cafe-sidebar-logo">☕</div>
          <div>
            <div className="cafe-sidebar-title">Cafe POS</div>
            <div className="cafe-sidebar-subtitle">Warm Espresso OS</div>
          </div>
        </div>

        <nav className="cafe-sidebar-nav">
          {navGroups.map((group) => (
            <div key={group.label} className="cafe-nav-group">
              <div className="cafe-nav-group-title">{group.label}</div>

              {group.items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`cafe-sidebar-link ${
                    activePage === item.key ? "active" : ""
                  }`}
                  onClick={() => onSwitchPage?.(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="cafe-sidebar-footer">
          <div className="cafe-sidebar-user">
            <strong>{user?.email || user?.username || "User"}</strong>
            <span>{user?.role || "staff"}</span>
          </div>

          <button
            type="button"
            className="cafe-sidebar-logout"
            onClick={onLogout}
          >
            Logout
          </button>
        </div>
      </aside>

      <div className="cafe-content">
        <header className="cafe-content-header no-print">
          <div>
            <h1>{title || "Cafe POS"}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>

          {actions && <div className="cafe-content-actions">{actions}</div>}
        </header>

        <main className="cafe-content-main">{children}</main>
      </div>
    </div>
  );
}
