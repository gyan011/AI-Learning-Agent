import { NavLink, useNavigate } from "react-router-dom";
import { LogOut, X } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { navigationItems } from "../config/navigation";
import { Logo } from "./ui";

const Sidebar = ({ mobileOpen = false, onClose = () => {} }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navLinkClasses = ({ isActive }) =>
    `group flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? "bg-[var(--color-primary-muted)] text-[var(--color-primary)]"
        : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]"
    }`;

  const content = (
    <>
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--color-border)] px-5">
        <Logo />

        <button
          onClick={onClose}
          className="rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wider text-[var(--color-text-faint)]">
          Workspace
        </p>

        <div className="space-y-0.5">
          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={navLinkClasses}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.name}
              </NavLink>
            );
          })}
        </div>
      </nav>

      <div className="shrink-0 border-t border-[var(--color-border)] p-3">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-danger-muted)] hover:text-[var(--color-danger)]"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed left-0 top-0 z-30 hidden h-screen w-64 flex-col border-r border-[var(--color-border)] bg-[var(--color-bg-subtle)] lg:flex">
        {content}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={onClose}
            aria-hidden="true"
          />

          <aside className="relative flex h-full w-72 max-w-[80%] flex-col border-r border-[var(--color-border)] bg-[var(--color-bg-subtle)]">
            {content}
          </aside>
        </div>
      )}
    </>
  );
};

export default Sidebar;
