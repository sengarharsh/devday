import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/useAuth";

const getFormattedDates = () => {
  const now = new Date();
  return {
    full: now.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    }),
    short: now.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
  };
};

const Navbar = ({ onToggleMobileMenu, mobileMenuOpen = false, onQuickAdd }) => {
  const { user, logout } = useAuth();
  const [openMenu, setOpenMenu] = useState(null); // null | "add" | "profile"
  const actionsRef = useRef(null);

  const displayName = user?.userName || user?.email || "Account";
  const dates = getFormattedDates();

  useEffect(() => {
    if (!openMenu) return undefined;

    const handleClickOutside = (e) => {
      if (actionsRef.current && !actionsRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  const handleToggleMenu = (menuKey) => {
    setOpenMenu((prev) => (prev === menuKey ? null : menuKey));
  };

  const handleSelectQuickAdd = (type) => {
    setOpenMenu(null);
    if (onQuickAdd) {
      onQuickAdd(type);
    }
  };

  const handleLogout = () => {
    setOpenMenu(null);
    logout();
  };

  return (
    <header className="dd-topbar">
      <div className="d-flex align-items-center gap-2 min-w-0">
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm d-md-none d-inline-flex align-items-center justify-content-center flex-shrink-0"
          style={{ width: "34px", height: "34px", padding: 0 }}
          onClick={onToggleMobileMenu}
          aria-label="Open navigation menu"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav-drawer"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M2 4h12M2 8h12M2 12h12"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <span className="dd-brand flex-shrink-0">
          <span className="dd-brand-mark" aria-hidden="true" />
          DevDay
        </span>

        <span
          className="dd-mono small dd-text-muted ms-2 ps-2 border-start text-nowrap"
          style={{ borderColor: "var(--dd-divider)" }}
        >
          <span className="d-none d-sm-inline">{dates.full}</span>
          <span className="d-inline d-sm-none">{dates.short}</span>
        </span>
      </div>

      <div ref={actionsRef} className="d-flex align-items-center gap-2 flex-shrink-0">
        {/* Quick Add (+) Dropdown */}
        <div className="dd-dropdown">
          <button
            type="button"
            className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
            onClick={() => handleToggleMenu("add")}
            aria-label="Quick add"
            aria-haspopup="menu"
            aria-expanded={openMenu === "add"}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M8 3v10M3 8h10"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
            <span className="d-none d-sm-inline">Add</span>
          </button>

          {openMenu === "add" && (
            <div className="dd-dropdown-menu" role="menu" aria-label="Quick add">
              <button
                type="button"
                className="dd-dropdown-item"
                role="menuitem"
                onClick={() => handleSelectQuickAdd("task")}
              >
                Add Task
              </button>
              <button
                type="button"
                className="dd-dropdown-item"
                role="menuitem"
                onClick={() => handleSelectQuickAdd("dsa")}
              >
                Add DSA Question
              </button>
              <button
                type="button"
                className="dd-dropdown-item"
                role="menuitem"
                onClick={() => handleSelectQuickAdd("activity")}
              >
                Log Activity
              </button>
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div className="dd-dropdown">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
            onClick={() => handleToggleMenu("profile")}
            aria-haspopup="menu"
            aria-expanded={openMenu === "profile"}
            title={user?.email || displayName}
          >
            <span
              className="text-truncate"
              style={{ maxWidth: "clamp(64px, 22vw, 120px)" }}
            >
              {displayName}
            </span>
            <svg
              width="12"
              height="12"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className="flex-shrink-0"
            >
              <path
                d="M4 6l4 4 4-4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {openMenu === "profile" && (
            <div
              className="dd-dropdown-menu"
              role="menu"
              aria-label="User menu"
              style={{ minWidth: "220px" }}
            >
              <div className="dd-dropdown-header">
                <div className="fw-semibold small text-truncate">
                  {displayName}
                </div>
                {user?.email && (
                  <div className="small dd-text-muted text-truncate">
                    {user.email}
                  </div>
                )}
              </div>
              <button
                type="button"
                className="dd-dropdown-item is-danger"
                role="menuitem"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
