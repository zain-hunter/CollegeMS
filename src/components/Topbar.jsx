import { useEffect, useRef, useState } from "react";
import {
  Bell, ChevronDown, Command, LogOut, Menu, Moon, Search, Settings2, Sun, UserRound,
} from "lucide-react";
import { getNavItems, roles } from "../data/portalConfig.js";

export default function Topbar({
  role, roleId, activeModule, searchValue, onSearchChange, notificationOpen,
  setNotificationOpen, profileOpen, setProfileOpen, onOpenMenu, onNavigate,
  onSwitchRole, onLogout,
}) {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("collegems.demo.theme") === "dark");
  const [searchFocused, setSearchFocused] = useState(false);
  const notificationRef = useRef(null);
  const profileRef = useRef(null);
  const searchInputRef = useRef(null);
  const notifications = [
    { title: "Fall examination timetable published", time: "12 min ago", tone: "violet" },
    { title: "New application needs review", time: "34 min ago", tone: "blue" },
    { title: "Payment receipt verified", time: "1 hour ago", tone: "green" },
  ];
  const matchingItems = searchValue.trim()
    ? getNavItems(roleId).filter((entry) => entry.label.toLowerCase().includes(searchValue.trim().toLowerCase()))
    : [];
  const currentLabel = activeModule === "dashboard"
    ? "Dashboard"
    : getNavItems(roleId).find((entry) => entry.id === activeModule)?.label || "Workspace";

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    localStorage.setItem("collegems.demo.theme", darkMode ? "dark" : "light");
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
            <Bell size={18} /><span className="notification-indicator" />
          </button>
          {notificationOpen && (
            <div className="floating-panel notification-panel">
              <div className="panel-heading"><div><strong>Notifications</strong><span>3 unread updates</span></div><button onClick={() => setNotificationOpen(false)}>Close</button></div>
              {notifications.map((notice) => (
                <div className="notification-item" key={notice.title}>
                  <span className={`notification-dot ${notice.tone}`} />
                  <div><strong>{notice.title}</strong><span>{notice.time}</span></div>
                </div>
              ))}
              <button className="panel-footer-action" onClick={() => { onNavigate(roleId === "student" || roleId === "teacher" ? "notifications" : "announcements"); setNotificationOpen(false); }}>View updates →</button>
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
            <span className="profile-avatar">{role.initials}</span>
            <span className="profile-trigger-copy"><strong>{role.label}</strong><span>Demo account</span></span>
            <ChevronDown size={15} />
          </button>
          {profileOpen && (
            <div className="floating-panel profile-panel">
              <div className="profile-menu-heading"><span className="profile-avatar">{role.initials}</span><div><strong>{role.label}</strong><span>Demo workspace</span></div></div>
              <div className="profile-menu-section">
                <span>SWITCH DEMO ROLE</span>
                <div className="role-switch-list">
                  {roles.map((item) => (
                    <button key={item.id} className={roleId === item.id ? "is-current" : ""} onClick={() => onSwitchRole(item.id)}>
                      <span className="role-mini-avatar">{item.initials}</span><span>{item.label}</span>
                      {roleId === item.id && <span className="role-current-mark">Current</span>}
                    </button>
                  ))}
                </div>
              </div>
              <button className="profile-menu-item" onClick={() => onNavigate("profile")}><UserRound size={16} /> My profile</button>
              {roleId === "admin" && <button className="profile-menu-item" onClick={() => onNavigate("system-settings")}><Settings2 size={16} /> Workspace settings</button>}
              <button className="profile-menu-item logout-item" onClick={onLogout}><LogOut size={16} /> Leave demo workspace</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
