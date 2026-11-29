import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

export default function ActivityChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 10, right: 4, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="attendanceFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" stopOpacity={0.15} />
            <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="engagementFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.09} />
            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--line-soft)" strokeDasharray="4 5" />
        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "var(--text-faint)", fontSize: 11 }} dy={10} />
        <YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--text-faint)", fontSize: 11 }} />
        <Tooltip
          contentStyle={{ borderRadius: 12, border: "1px solid var(--line)", boxShadow: "0 8px 24px #172b4d18", background: "var(--surface)" }}
          labelStyle={{ color: "var(--text-strong)", fontWeight: 700, fontSize: 12 }}
        />
        <Area type="monotone" dataKey="attendance" name="Attendance" stroke="#2563eb" strokeWidth={2.5} fill="url(#attendanceFill)" />
        <Area type="monotone" dataKey="enrollment" name="Engagement" stroke="#8b5cf6" strokeWidth={2} fill="url(#engagementFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
