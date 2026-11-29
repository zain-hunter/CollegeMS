import {
  Activity, Award, BadgeCheck, BadgeDollarSign, Bell, BookOpen, Boxes, BusFront,
  CalendarCheck, CalendarClock, CalendarDays, ChartNoAxesCombined, ClipboardList,
  ContactRound, CreditCard, FileText, FileUser, Files, GraduationCap, LayoutDashboard,
  LibraryBig, LifeBuoy, Megaphone, MessageCircle, ReceiptText, School, ScrollText,
  Settings2, UserRound, UsersRound, WalletCards, X,
} from "lucide-react";
import { getNavItems, getRole, navigation } from "../data/portalConfig.js";

const iconMap = {
  Activity, Award, BadgeCheck, BadgeDollarSign, Bell, BookOpen, Boxes, BusFront,
  CalendarCheck, CalendarClock, CalendarDays, ChartNoAxesCombined, ClipboardList,
  ContactRound, CreditCard, FileText, FileUser, Files, GraduationCap, LayoutDashboard,
  LibraryBig, LifeBuoy, Megaphone, MessageCircle, ReceiptText, School, ScrollText,
  Settings2, UserRound, UsersRound, WalletCards,
};

function NavIcon({ name, size = 18 }) {
  const Icon = iconMap[name] || Activity;
  return <Icon size={size} strokeWidth={1.85} aria-hidden="true" />;
}

export default function Sidebar({ roleId, activeModule, open, onClose, onNavigate }) {
  const role = getRole(roleId);
  const helpModule = getNavItems(roleId).some((entry) => entry.id === "complaints")
    ? "complaints"
    : getNavItems(roleId).some((entry) => entry.id === "messages") ? "messages" : "announcements";

  return (
    <>
      <div className={`sidebar-scrim ${open ? "is-visible" : ""}`} onClick={onClose} />
      <aside className={`sidebar ${open ? "is-open" : ""}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <div className="brand-mark"><GraduationCap size={23} strokeWidth={2.2} /></div>
          <div className="brand-copy"><strong>CollegeMS</strong><span>Management system</span></div>
          <button className="icon-button sidebar-close" aria-label="Close navigation" onClick={onClose}><X size={19} /></button>
        </div>
        <div className="workspace-switcher">
          <div className="workspace-avatar">{role.initials}</div>
          <div className="workspace-copy"><strong>{role.portal}</strong><span>Northfield College</span></div>
          <span className="workspace-caret">⌄</span>
        </div>
        <nav className="sidebar-nav">
          {navigation[roleId].map((section) => (
            <section className="nav-section" key={section.group} aria-label={section.group}>
              <h2 className="nav-section-title">{section.group}</h2>
              {section.items.map((entry) => (
                <button
                  type="button"
                  key={entry.id}
                  className={`nav-item ${activeModule === entry.id ? "is-active" : ""}`}
                  onClick={() => onNavigate(entry.id)}
                  aria-current={activeModule === entry.id ? "page" : undefined}
                >
                  <NavIcon name={entry.icon} />
                  <span>{entry.label}</span>
                  {entry.id === "approvals" && roleId !== "student" && <span className="nav-count">4</span>}
                </button>
              ))}
            </section>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button type="button" className="help-card" onClick={() => onNavigate(helpModule)} aria-label="Open campus help and requests">
            <div className="help-card-icon"><LifeBuoy size={17} /></div>
            <div><strong>Need a hand?</strong><span>Visit the help center</span></div>
            <span className="help-arrow">↗</span>
          </button>
          <div className="sidebar-version"><span className="demo-dot" /> Demo workspace <span className="version-number">v0.1</span></div>
        </div>
      </aside>
    </>
  );
}
