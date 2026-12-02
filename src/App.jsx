import { lazy, Suspense, useState } from "react";
import { Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { getRole, isRoleAllowed } from "./data/portalConfig.js";
import { useAuth } from "./context/AuthContext.jsx";
import Sidebar from "./components/Sidebar.jsx";
import Topbar from "./components/Topbar.jsx";

const Dashboard = lazy(() => import("./components/Dashboard.jsx"));
const ModulePage = lazy(() => import("./components/ModulePage.jsx"));

function PageLoader() {
  return <div className="module-loading"><span className="loader-ring" />Loading workspace…</div>;
}

function LoginPage() {
  const navigate = useNavigate();
  const { user, loading, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  if (loading) return <PageLoader />;
  if (user) return <Navigate to={`/portal/${user.role}/dashboard`} replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setErrorMessage("");
    try {
      const authenticatedUser = await login({ email, password });
      navigate(`/portal/${authenticatedUser.role}/dashboard`, { replace: true });
      toast.success("Signed in successfully");
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Unable to sign in. Check your connection and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-decoration login-decoration-one" />
      <div className="login-decoration login-decoration-two" />
      <section className="login-card">
        <div className="login-brand">
          <div className="brand-mark"><GraduationCap size={24} strokeWidth={2.2} /></div>
          <div><strong>CollegeMS</strong><span>Campus, connected.</span></div>
        </div>
        <div className="login-eyebrow"><Sparkles size={14} /> SECURE CAMPUS ACCESS</div>
        <h1>Welcome back</h1>
        <p className="login-intro">Sign in with your CollegeMS account to continue.</p>
        <form className="login-form" onSubmit={handleSubmit}>
          <label className="form-field">
            <span>Email address</span>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="form-field">
            <span>Password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {errorMessage && <p className="field-error" role="alert">{errorMessage}</p>}
          <button className="button button-primary login-submit" disabled={submitting}>
            {submitting ? "Signing in…" : "Sign in"} <span aria-hidden="true">→</span>
          </button>
        </form>
        <div className="login-notice">
          <ShieldCheck size={17} />
          <p><strong>Secure authentication</strong><br />Your access is determined by your account permissions.</p>
        </div>
        <div className="login-footer">College Management System <span>·</span> Connected API</div>
      </section>
      <Toaster position="top-right" toastOptions={{ duration: 2800 }} />
    </main>
  );
}

function PortalRoute() {
  const { role: routeRole, moduleId: requestedModule } = useParams();
  const navigate = useNavigate();
  const { user, loading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (routeRole !== user.role) {
    return <Navigate to={`/portal/${user.role}/dashboard`} replace />;
  }

  const role = getRole(user.role);
  const moduleId = role && isRoleAllowed(user.role, requestedModule)
    ? requestedModule
    : "dashboard";

  if (!role) return <Navigate to="/login" replace />;
  if (moduleId !== requestedModule) return <Navigate to={`/portal/${user.role}/dashboard`} replace />;

  const navigateTo = (nextModule) => {
    navigate(`/portal/${user.role}/${nextModule}`);
    setMobileOpen(false);
    setSearchValue("");
    setNotificationOpen(false);
    setProfileOpen(false);
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
      toast.success("Signed out successfully");
    } catch (error) {
      toast.error(error.response?.data?.message || "Sign out failed. Please retry.");
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        roleId={user.role}
        activeModule={moduleId}
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        onNavigate={navigateTo}
      />
      <div className="app-main">
        <Topbar
          role={role}
          user={user}
          roleId={user.role}
          activeModule={moduleId}
          searchValue={searchValue}
          onSearchChange={setSearchValue}
          notificationOpen={notificationOpen}
          setNotificationOpen={setNotificationOpen}
          profileOpen={profileOpen}
          setProfileOpen={setProfileOpen}
          onOpenMenu={() => setMobileOpen(true)}
          onNavigate={navigateTo}
          onLogout={handleLogout}
        />
        <main className="page-content" key={`${user.role}-${moduleId}`}>
          <Suspense fallback={<PageLoader />}>
            {moduleId === "dashboard"
              ? <Dashboard user={user} />
              : <ModulePage roleId={user.role} moduleId={moduleId} />}
          </Suspense>
          <footer className="page-footer">
            <span>© {new Date().getFullYear()} CollegeMS · Campus, connected.</span>
            <span><span className="demo-dot" /> Authenticated API session</span>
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
