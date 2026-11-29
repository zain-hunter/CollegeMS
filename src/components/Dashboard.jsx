import { lazy, Suspense } from "react";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, ArrowUp, Award, BadgeCheck, CalendarDays,
  ChartNoAxesCombined, ChevronRight, CircleAlert, Clock3, CreditCard, FileText,
  GraduationCap, Plus, UserPlus, UsersRound,
} from "lucide-react";
import { activityFeed, chartData, dashboardByRole, moduleDefinitions } from "../data/portalConfig.js";

const ActivityChart = lazy(() => import("./ActivityChart.jsx"));

const iconForMetric = [GraduationCap, UsersRound, CalendarDays, CircleAlert];
const activityIcons = { CalendarDays, UserPlus, BadgeCheck, ChartNoAxesCombined };

function MetricCard({ metric, index }) {
  const [label, value, note, trend] = metric;
  const Icon = iconForMetric[index] || ChartNoAxesCombined;
  const trendIcon = trend === "up" ? <ArrowUpRight size={14} /> : trend === "warning" ? <ArrowDownRight size={14} /> : null;
  return (
    <article className="metric-card">
      <div className="metric-topline"><span>{label}</span><span className={`metric-icon metric-icon-${index}`}><Icon size={18} /></span></div>
      <div className="metric-value">{value}</div>
      <div className="metric-note">
        {trend !== "neutral" && <span className={`metric-trend ${trend}`}>{trendIcon}{note}</span>}
        {trend === "neutral" && <span className="metric-neutral">{note}</span>}
        {trend !== "neutral" && <span className="metric-caption">vs previous period</span>}
      </div>
    </article>
  );
}

function ActivityPanel({ roleId, onNavigate }) {
  const entries = roleId === "student"
    ? [
      { title: "Assignment feedback is ready", detail: "Data Structures · 22 minutes ago", icon: "FileText", color: "blue" },
      { title: "Fall midterm schedule published", detail: "Examination Office · 1 hour ago", icon: "CalendarDays", color: "violet" },
      { title: "Fee payment receipt verified", detail: "Finance Office · Yesterday", icon: "BadgeCheck", color: "green" },
      { title: "Your course materials were updated", detail: "Database Systems · Yesterday", icon: "ChartNoAxesCombined", color: "amber" },
    ]
    : activityFeed;
  return (
    <section className="surface-card activity-card">
      <div className="surface-card-heading"><div><h2>Recent activity</h2><p>Updates from across your workspace</p></div><button className="text-button" onClick={() => onNavigate(roleId === "student" || roleId === "teacher" ? "notifications" : "announcements")}>View all <ArrowRight size={14} /></button></div>
      <div className="activity-list">
        {entries.map((entry) => {
          const Icon = activityIcons[entry.icon] || FileText;
          return (
            <div className="activity-row" key={entry.title}>
              <span className={`activity-icon ${entry.color}`}><Icon size={17} /></span>
              <div className="activity-copy"><strong>{entry.title}</strong><span>{entry.detail}</span></div>
              <ChevronRight className="activity-chevron" size={16} />
            </div>
          );
        })}
      </div>
    </section>
  );
}

function QuickLinks({ roleId, onNavigate }) {
  const linkIds = roleId === "student"
    ? ["submissions", "timetable", "results"]
    : roleId === "teacher"
      ? ["attendance", "assignments", "results"]
      : roleId === "accountant"
        ? ["invoices", "payments", "reports"]
        : roleId === "admission_officer"
          ? ["admissions", "students", "documents"]
          : roleId === "hr_officer"
            ? ["employees", "leave", "payroll"]
            : roleId === "exam_officer"
              ? ["examinations", "results", "documents"]
              : ["students", "approvals", "reports"];
  const icons = [FileText, CalendarDays, Award, UsersRound, BadgeCheck, ChartNoAxesCombined, CreditCard, UserPlus];
  return (
    <section className="surface-card quick-links-card">
      <div className="surface-card-heading"><div><h2>Quick access</h2><p>Your frequently used modules</p></div><span className="quick-links-label">SHORTCUTS</span></div>
      <div className="quick-links-list">
        {linkIds.map((id, index) => {
          const Icon = icons[index % icons.length];
          return (
            <button key={id} className="quick-link" onClick={() => onNavigate(id)}>
              <span className={`quick-link-icon quick-link-${index}`}><Icon size={17} /></span>
              <span>{moduleDefinitions[id]?.title || id}</span>
              <ArrowRight size={15} />
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default function Dashboard({ roleId, onNavigate }) {
  const config = dashboardByRole[roleId] || dashboardByRole.student;
  const dateLabel = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date());
  return (
    <div className="dashboard-page">
      <div className="page-heading dashboard-heading">
        <div>
          <div className="eyebrow-label"><span className="eyebrow-line" /> YOUR OVERVIEW</div>
          <h1>Good morning, {roleId === "student" ? "Alex" : roleId === "teacher" ? "Priya" : "there"} <span className="wave">✦</span></h1>
          <p>{config.welcome}</p>
        </div>
        <div className="dashboard-heading-actions">
          <div className="date-chip"><CalendarDays size={15} />{dateLabel}</div>
          {roleId === "teacher" && <button className="button button-primary button-compact" onClick={() => onNavigate("attendance")}><Plus size={16} /> Mark attendance</button>}
          {roleId === "admission_officer" && <button className="button button-primary button-compact" onClick={() => onNavigate("admissions")}><Plus size={16} /> New application</button>}
          {roleId === "accountant" && <button className="button button-primary button-compact" onClick={() => onNavigate("payments")}><Plus size={16} /> Record payment</button>}
        </div>
      </div>

      <div className="metrics-grid">
        {config.metrics.map((metric, index) => <MetricCard key={metric[0]} metric={metric} index={index} />)}
      </div>

      <div className="dashboard-main-grid">
        <section className="surface-card chart-card">
          <div className="surface-card-heading chart-heading">
            <div><h2>Campus activity</h2><p>Weekly overview of engagement</p></div>
            <span className="select-chip">This week</span>
          </div>
          <div className="chart-summary"><strong>{roleId === "student" ? "94%" : "91.4%"}</strong><span><span className="chart-positive"><ArrowUp size={12} /> 4.8%</span> vs last week</span></div>
          <div className="chart-legend"><span><i className="legend-dot attendance-dot" />Attendance</span><span><i className="legend-dot enrollment-dot" />Engagement</span></div>
          <div className="chart-area">
            <Suspense fallback={<div className="chart-placeholder">Preparing campus activity…</div>}>
              <ActivityChart data={chartData} />
            </Suspense>
          </div>
        </section>
        <ActivityPanel roleId={roleId} onNavigate={onNavigate} />
      </div>

      <div className="dashboard-bottom-grid">
        <QuickLinks roleId={roleId} onNavigate={onNavigate} />
        <section className="surface-card upcoming-card">
          <div className="surface-card-heading"><div><h2>Coming up</h2><p>Important dates on your calendar</p></div><button className="text-button" onClick={() => onNavigate(roleId === "student" ? "timetable" : "examinations")}>Calendar <ArrowRight size={14} /></button></div>
          <div className="upcoming-list">
            <div className="upcoming-item"><div className="date-tile"><strong>02</strong><span>DEC</span></div><div className="upcoming-copy"><strong>Fall midterm · Data Structures</strong><span><Clock3 size={13} />9:00 AM · Hall A</span></div><span className="upcoming-tag exam-tag">EXAM</span></div>
            <div className="upcoming-item"><div className="date-tile green-date"><strong>05</strong><span>DEC</span></div><div className="upcoming-copy"><strong>Linked list implementation</strong><span><Clock3 size={13} />11:59 PM · Assignment</span></div><span className="upcoming-tag due-tag">DUE</span></div>
            <div className="upcoming-item"><div className="date-tile amber-date"><strong>09</strong><span>DEC</span></div><div className="upcoming-copy"><strong>Faculty development day</strong><span><Clock3 size={13} />All day · Conference Hall</span></div><span className="upcoming-tag event-tag">EVENT</span></div>
          </div>
        </section>
      </div>
    </div>
  );
}
