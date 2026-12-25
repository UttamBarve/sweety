import {
  Link,
  NavLink,
  Outlet,
  useNavigate,
} from "react-router-dom";

import { useAuth } from "../../context/AuthContext.jsx";

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const links = [
    {
      to: "/dashboard",
      label: "Dashboard",
    },
    {
      to: "/readings",
      label: "Readings",
    },
    {
      to: "/reports",
      label: "Reports",
    },
  ];

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">

        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">

          <Link
            to="/dashboard"
            className="flex items-center gap-3"
          >
            <span className="brand-mark small">S</span>

            <span className="text-xl font-bold text-emerald-900">
              Sweety
            </span>
          </Link>

          <nav
            aria-label="Main navigation"
            className="order-3 flex w-full gap-1 sm:order-none sm:w-auto"
          >
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden max-w-40 truncate text-sm font-medium text-slate-600 md:block">
              {user.name}
            </span>

            <button
              type="button"
              onClick={handleLogout}
              className="btn-secondary"
            >
              Sign out
            </button>
          </div>

        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}