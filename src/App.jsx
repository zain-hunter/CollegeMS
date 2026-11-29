import { lazy, Suspense, useMemo, useState } from "react";
import { Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { getRole, isRoleAllowed, roles } from "./data/portalConfig.js";
import Sidebar from "./components/Sidebar.jsx";
import Topbar from "./components/Topbar.jsx";

const Dashboard = lazy(() => import("./components/Dashboard.jsx"));
const ModulePage = lazy(() => import("./components/ModulePage.jsx"));

function PageLoader() {
  return <div className="module-loading"><span className="loader-ring" />Loading workspace…</div>;
}

function LoginPage() {
  const navigate = useNavigate();
  const [roleId, setRoleId] = useState("principal");

  const enterDemo = () => {
    localStorage.setItem("collegems.demo.role", roleId);
    navigate(`/portal/${roleId}/dashboard`);
    toast.success(`Welcome to the ${getRole(roleId).label} demo`);
  };

  return (
    <main className="login-page">
      <div className="login-decoration login-decoration-one" />
      <div className="login-decoration login-decoration-two" />
      <section className="login-card">
        <div className="login-brand">
          <div className="brand-mark"><GraduationCap size={24} strokeWidth={2.2} /></div>
          <div>
            <strong>CollegeMS</strong>
            <span>Campus, connected.</span>
          </div>
        </div>
        <div className="login-eyebrow"><Sparkles size={14} /> YOUR CAMPUS WORKSPACE</div>
        <h1>Welcome back</h1>
        <p className="login-intro">Choose a demo role to explore the College Management System.</p>
        <label className="field-label" htmlFor="demo-role">Enter the workspace as</label>
        <div className="select-shell login-select-shell">
          <select id="demo-role" value={roleId} onChange={(event) => setRoleId(event.target.value)}>
            {roles.map((role) => <option value={role.id} key={role.id}>{role.label}</option>)}
          </select>
        </div>
        <button className="button button-primary login-submit" onClick={enterDemo}>
          Open demo workspace <span aria-hidden="true">→</span>
        </button>
        <div className="login-notice">
          <ShieldCheck size={17} />
          <p><strong>Demo mode</strong><br />No password or real account is used. Connect the backend auth API before production.</p>
        </div>
        <div className="login-footer">College Management System <span>·</span> Demo environment</div>
      </section>
      <Toaster position="top-right" toastOptions={{ duration: 2800 }} />
    </main>
  );
}

function PortalRoute() {
  const { role: roleId, moduleId: requestedModule } = useParams();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const role = getRole(roleId);

  const moduleId = useMemo(() => {
    if (!role) return "dashboard";
    return isRoleAllowed(roleId, requestedModule) ? requestedModule : "dashboard";
  }, [role, roleId, requestedModule]);

  if (!role) return <Navigate to="/login" replace />;
  if (moduleId !== requestedModule) return <Navigate to={`/portal/${roleId}/dashboard`} replace />;

  const navigateTo = (nextModule) => {
    navigate(`/portal/${roleId}/${nextModule}`);
    setMobileOpen(false);
    setSearchValue("");
    setNotificationOpen(false);
    setProfileOpen(false);
  };

  const switchRole = (nextRole) => {
    localStorage.setItem("collegems.demo.role", nextRole);
    navigate(`/portal/${nextRole}/dashboard`);
    setProfileOpen(false);
    setMobileOpen(false);
  };

  const logout = () => {
    localStorage.removeItem("collegems.demo.role");
    navigate("/login");
    toast.success("You’ve left the demo workspace");
  };

  return (
    <div className="app-shell">
      <Sidebar
        roleId={roleId}
        activeModule={moduleId}
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        onNavigate={navigateTo}
      />
      <div className="app-main">
        <Topbar
          role={role}
          roleId={roleId}
          activeModule={moduleId}
          searchValue={searchValue}
          onSearchChange={setSearchValue}
          notificationOpen={notificationOpen}
          setNotificationOpen={setNotificationOpen}
          profileOpen={profileOpen}
          setProfileOpen={setProfileOpen}
          onOpenMenu={() => setMobileOpen(true)}
          onNavigate={navigateTo}
          onSwitchRole={switchRole}
          onLogout={logout}
        />
        <main className="page-content" key={`${roleId}-${moduleId}`}>
          <Suspense fallback={<PageLoader />}>
            {moduleId === "dashboard"
              ? <Dashboard roleId={roleId} onNavigate={navigateTo} />
              : <ModulePage roleId={roleId} moduleId={moduleId} />}
          </Suspense>
          <footer className="page-footer">
            <span>© {new Date().getFullYear()} CollegeMS · Campus, connected.</span>
            <span><span className="demo-dot" /> Demo data · Not connected to a live institution</span>
          </footer>
        </main>
      </div>
      <Toaster position="top-right" toastOptions={{ duration: 2800 }} />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/portal/:role/:moduleId" element={<PortalRoute />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
