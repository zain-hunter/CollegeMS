import { useEffect, useRef, useState } from "react";
import {
  Bell, ChevronDown, Command, LogOut, Menu, Moon, Search, Settings2, Sun, UserRound,
} from "lucide-react";
import { getNavItems } from "../data/portalConfig.js";

export default function Topbar({
  role, roleId, activeModule, searchValue, onSearchChange, notificationOpen,
  setNotificationOpen, profileOpen, setProfileOpen, onOpenMenu, onNavigate,
  user, onLogout,
}) {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("collegems.theme") === "dark");
  const [searchFocused, setSearchFocused] = useState(false);
  const notificationRef = useRef(null);
  const profileRef = useRef(null);
  const searchInputRef = useRef(null);
  const initials = user?.name
    ?.split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || role.initials;
  const matchingItems = searchValue.trim()
    ? getNavItems(roleId).filter((entry) => entry.label.toLowerCase().includes(searchValue.trim().toLowerCase()))
    : [];
  const currentLabel = activeModule === "dashboard"
    ? "Dashboard"
    : getNavItems(roleId).find((entry) => entry.id === activeModule)?.label || "Workspace";

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    localStorage.setItem("collegems.theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setNotificationOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [setNotificationOpen, setProfileOpen]);

  const handleSearchKeyDown = (event) => {
    if (event.key === "Escape") {
      onSearchChange("");
      setSearchFocused(false);
    } else if (event.key === "Enter" && matchingItems[0]) {
      onNavigate(matchingItems[0].id);
      setSearchFocused(false);
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-leading">
        <button className="icon-button mobile-menu-button" aria-label="Open navigation" onClick={onOpenMenu}><Menu size={21} /></button>
        <div className="breadcrumbs"><span>Workspace</span><span className="breadcrumb-separator">/</span><strong>{currentLabel}</strong></div>
      </div>
      <div className="topbar-actions">
        <div className={`global-search ${searchFocused ? "is-focused" : ""}`}>
          <Search size={16} aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="search"
            aria-label="Search navigation"
            placeholder="Search anything..."
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => window.setTimeout(() => setSearchFocused(false), 120)}
            onKeyDown={handleSearchKeyDown}
          />
          <kbd><Command size={11} /> K</kbd>
          {searchFocused && matchingItems.length > 0 && (
            <div className="search-results">
              <span className="search-results-label">NAVIGATION</span>
              {matchingItems.slice(0, 5).map((entry) => (
                <button key={entry.id} onMouseDown={() => onNavigate(entry.id)}>
                  <span>{entry.label}</span><span>Open →</span>
                </button>
              ))}
            </div>
          )}
          {searchFocused && searchValue.trim() && matchingItems.length === 0 && (
            <div className="search-results search-empty">No matching pages for this role.</div>
          )}
        </div>
        <button
          type="button"
          className="icon-button theme-toggle"
          aria-label={`Switch to ${darkMode ? "light" : "dark"} theme`}
          onClick={() => setDarkMode((value) => !value)}
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <div className="popup-anchor" ref={notificationRef}>
          <button
            type="button"
            className={`icon-button notification-button ${notificationOpen ? "is-selected" : ""}`}
            aria-label="Notifications"
            aria-expanded={notificationOpen}
            onClick={() => { setNotificationOpen((value) => !value); setProfileOpen(false); }}
          >
            <Bell size={18} />
          </button>
          {notificationOpen && (
            <div className="floating-panel notification-panel">
              <div className="panel-heading"><div><strong>Notifications</strong><span>Live notifications unavailable</span></div><button onClick={() => setNotificationOpen(false)}>Close</button></div>
              <div className="notification-item"><div><strong>Notifications API is not available</strong><span>This backend does not expose a notifications endpoint yet.</span></div></div>
            </div>
          )}
        </div>
        <div className="topbar-divider" />
        <div className="popup-anchor" ref={profileRef}>
          <button
            type="button"
            className="profile-trigger"
            aria-expanded={profileOpen}
            onClick={() => { setProfileOpen((value) => !value); setNotificationOpen(false); }}
          >
            <span className="profile-avatar">{initials}</span>
            <span className="profile-trigger-copy"><strong>{user.name}</strong><span>{role.label}</span></span>
            <ChevronDown size={15} />
          </button>
          {profileOpen && (
            <div className="floating-panel profile-panel">
              <div className="profile-menu-heading"><span className="profile-avatar">{initials}</span><div><strong>{user.name}</strong><span>{user.email}</span></div></div>
              <button className="profile-menu-item" onClick={() => onNavigate("profile")}><UserRound size={16} /> My profile</button>
              {roleId === "admin" && <button className="profile-menu-item" onClick={() => onNavigate("system-settings")}><Settings2 size={16} /> Workspace settings</button>}
              <button className="profile-menu-item logout-item" onClick={onLogout}><LogOut size={16} /> Sign out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
