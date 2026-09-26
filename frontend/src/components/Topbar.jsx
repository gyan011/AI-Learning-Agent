import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, LogOut, Menu, Search, User, X } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { navigationItems } from "../config/navigation";
import { Avatar } from "./ui";

const Topbar = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const searchRef = useRef(null);
  const profileRef = useRef(null);

  const filteredItems = navigationItems.filter((item) => {
    const query = search.toLowerCase().trim();
    if (!query) return false;

    return (
      item.name.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query)
    );
  });

  const handleNavigate = (path) => {
    navigate(path);
    setSearch("");
    setShowSearch(false);
    setShowProfile(false);
  };

  const handleLogout = () => {
    setShowProfile(false);
    logout();
    navigate("/login");
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSearch(false);
      }

      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfile(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () =>
      document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-[var(--color-border)] bg-[var(--color-bg)]/90 px-4 backdrop-blur sm:px-6">
      <button
        onClick={onMenuClick}
        className="rounded-[var(--radius-sm)] p-2 text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div ref={searchRef} className="relative w-full max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-faint)]" />

        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setShowSearch(true);
          }}
          onFocus={() => search.trim() && setShowSearch(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setSearch("");
              setShowSearch(false);
            }
            if (e.key === "Enter" && filteredItems.length > 0) {
              handleNavigate(filteredItems[0].path);
            }
          }}
          placeholder="Search features..."
          className="h-9 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-9 pr-8 text-sm text-[var(--color-text)] outline-none placeholder:text-[var(--color-text-faint)] focus:border-[var(--color-primary)]"
        />

        {search && (
          <button
            onClick={() => {
              setSearch("");
              setShowSearch(false);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-faint)] hover:text-[var(--color-text)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}

        {showSearch && search.trim() && (
          <div className="absolute left-0 top-11 z-50 w-full overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] shadow-lg">
            {filteredItems.length > 0 ? (
              <div className="p-1.5">
                {filteredItems.map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.path}
                      onClick={() => handleNavigate(item.path)}
                      className="flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-left transition-colors hover:bg-[var(--color-surface-hover)]"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--color-text)]">
                          {item.name}
                        </p>
                        <p className="truncate text-xs text-[var(--color-text-muted)]">
                          {item.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="px-4 py-6 text-center text-sm text-[var(--color-text-muted)]">
                No matching feature found.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-3">
        <div ref={profileRef} className="relative">
          <button
            onClick={() => setShowProfile(!showProfile)}
            className="flex items-center gap-2 rounded-[var(--radius-md)] py-1 pl-1 pr-2 transition-colors hover:bg-[var(--color-surface-hover)]"
          >
            <Avatar name={user?.name} size={32} />

            <span className="hidden text-sm font-medium text-[var(--color-text)] sm:block">
              {user?.name || "Learner"}
            </span>

            <ChevronDown
              className={`hidden h-4 w-4 text-[var(--color-text-faint)] transition-transform sm:block ${
                showProfile ? "rotate-180" : ""
              }`}
            />
          </button>

          {showProfile && (
            <div className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-raised)] shadow-lg">
              <div className="border-b border-[var(--color-border)] p-3">
                <p className="truncate text-sm font-medium text-[var(--color-text)]">
                  {user?.name || "Learner"}
                </p>
                <p className="truncate text-xs text-[var(--color-text-muted)]">
                  {user?.email || "Student account"}
                </p>
              </div>

              <div className="p-1.5">
                <button
                  onClick={() => handleNavigate("/dashboard")}
                  className="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-left text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]"
                >
                  <User className="h-4 w-4" />
                  Profile
                </button>

                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-left text-sm text-[var(--color-danger)] hover:bg-[var(--color-danger-muted)]"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;
