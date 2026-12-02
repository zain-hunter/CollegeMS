import { useQuery } from "@tanstack/react-query";
import { Activity, CircleAlert, ShieldCheck } from "lucide-react";
import { getHealth } from "../services/collegeApi.js";
import { getDashboardSnapshot } from "../services/domainApi.js";

function snapshotMetrics(data) {
  const metrics = [];
  const addValues = (value, prefix = "", depth = 0) => {
    if (!value || typeof value !== "object" || depth > 2) return;
    for (const [key, entry] of Object.entries(value)) {
      if (["items", "pagination", "_id", "__v"].includes(key)) continue;
      const label = prefix ? `${prefix} ${key}` : key;
      if (typeof entry === "number" || typeof entry === "string" || typeof entry === "boolean") {
        metrics.push([label.replace(/([A-Z])/g, " $1"), String(entry)]);
      } else if (entry && typeof entry === "object" && !Array.isArray(entry)) {
        addValues(entry, label, depth + 1);
      }
      if (metrics.length >= 6) return;
    }
  };

  if (Array.isArray(data?.items)) {
    const total = data.pagination?.total ?? data.items.length;
    return [["Records", String(total)]];
  }
  addValues(data?.overview || data?.performance || data);
  return metrics;
}

export default function Dashboard({ user }) {
  const { data: health, isPending, isError } = useQuery({
    queryKey: ["api-health"],
    queryFn: getHealth,
    retry: false,
  });
  const {
    data: snapshot,
    isPending: snapshotPending,
    error: snapshotError,
  } = useQuery({
    queryKey: ["dashboard-snapshot", user.role],
    queryFn: () => getDashboardSnapshot(user.role),
    retry: false,
  });
  const metrics = snapshotMetrics(snapshot?.data);

  return (
    <div className="dashboard-page">
      <div className="page-heading dashboard-heading">
        <div>
          <div className="eyebrow-label"><span className="eyebrow-line" /> AUTHENTICATED WORKSPACE</div>
          <h1>Welcome, {user.name}</h1>
          <p>Your signed-in account and API connection status.</p>
        </div>
      </div>

      <div className="metrics-grid">
        <article className="metric-card">
          <div className="metric-topline"><span>Account</span><span className="metric-icon metric-icon-0"><ShieldCheck size={18} /></span></div>
          <div className="metric-value">{user.role.replaceAll("_", " ")}</div>
          <div className="metric-note"><span className="metric-neutral">{user.email}</span></div>
        </article>
        <article className="metric-card">
          <div className="metric-topline"><span>API status</span><span className="metric-icon metric-icon-1"><Activity size={18} /></span></div>
          <div className="metric-value">{isPending ? "Checking" : health?.status || "Unavailable"}</div>
          <div className="metric-note"><span className="metric-neutral">{health?.database || (isError ? "API could not be reached" : "Checking backend")}</span></div>
        </article>
      </div>

      <section className="surface-card activity-card">
        <div className="surface-card-heading">
          <div>
            <h2>{snapshot?.label || "Role workspace"}</h2>
            <p>Summary data is requested from the live APIs available to your role.</p>
          </div>
          {snapshotError && <CircleAlert size={20} aria-hidden="true" />}
        </div>
        {snapshotPending && <p>Loading role-specific data…</p>}
        {snapshotError && (
          <div className="module-error" role="alert">
            <CircleAlert size={20} />
            <div>
              <strong>Unable to load role data</strong>
              <span>{snapshotError.response?.data?.message || snapshotError.message || "The API request failed."}</span>
            </div>
          </div>
        )}
        {!snapshotPending && !snapshotError && metrics.length > 0 && (
          <dl className="profile-details">
            {metrics.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        )}
        {!snapshotPending && !snapshotError && metrics.length === 0 && (
          <p>No summary values have been returned yet. Open a module to view its live records.</p>
        )}
      </section>
    </div>
  );
}
