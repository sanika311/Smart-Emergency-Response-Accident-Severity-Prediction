import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Car,
  Download,
  Eye,
  FileText,
  Filter,
  Gauge,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { buildDownloadUrl, fetchAnalytics } from "../api/client";
import ChartCard from "../components/ChartCard";
import KpiCard from "../components/KpiCard";
import SeverityBadge from "../components/SeverityBadge";

const SEVERITY_COLORS = {
  Slight: "#10b981",
  Serious: "#f59e0b",
  Fatal: "#ef4444",
};

export default function OverviewPage() {
  const [filters, setFilters] = useState({
    weather: "All",
    urban_or_rural: "All",
    road_type: "All",
    severity: "All",
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchAnalytics(filters)
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active) setError("Could not load analytics from backend API.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setFilters({
      weather: "All",
      urban_or_rural: "All",
      road_type: "All",
      severity: "All",
    });
  };

  const csvUrl = buildDownloadUrl("/api/export/csv", filters);
  const pdfUrl = buildDownloadUrl("/api/report/pdf", filters);

  if (loading && !data) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        Loading accident analytics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const options = data?.filter_options || {};

  return (
    <div className="space-y-6">
      {/* Header & Exports */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Smart Emergency Response &amp; Accident Severity Prediction System
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Accident Analytics Overview
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Explore temporal, environmental, and roadway patterns across the active dataset.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={csvUrl}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <Download className="h-4 w-4 text-slate-500" />
            Export Filtered CSV
          </a>
          <a
            href={pdfUrl}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-blue-700"
          >
            <FileText className="h-4 w-4" />
            Download PDF Report
          </a>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Filter className="h-4 w-4" />
            Filters
          </div>

          <select
            value={filters.weather}
            onChange={(e) => handleFilterChange("weather", e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="All">All Weather</option>
            {(options.weather || []).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <select
            value={filters.urban_or_rural}
            onChange={(e) => handleFilterChange("urban_or_rural", e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="All">Urban &amp; Rural</option>
            {(options.urban_or_rural || []).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <select
            value={filters.road_type}
            onChange={(e) => handleFilterChange("road_type", e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="All">All Road Types</option>
            {(options.road_type || []).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <select
            value={filters.severity}
            onChange={(e) => handleFilterChange("severity", e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="All">All Severities</option>
            {(options.severity || []).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <button
            onClick={resetFilters}
            className="ml-auto text-xs font-medium text-blue-600 hover:text-blue-700"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          title="Total Accidents"
          value={(kpis.total_accidents || 0).toLocaleString()}
          subtitle="Matching active filters"
          icon={Car}
          tone="blue"
        />
        <KpiCard
          title="Total Casualties"
          value={(kpis.total_casualties || 0).toLocaleString()}
          subtitle="Recorded across incidents"
          icon={Users}
          tone="indigo"
        />
        <KpiCard
          title="Serious & Fatal Rate"
          value={`${kpis.high_severity_rate || 0}%`}
          subtitle="Combined high-risk share"
          icon={AlertTriangle}
          tone="rose"
        />
        <KpiCard
          title="Avg Speed Limit"
          value={`${kpis.avg_speed_limit || 0} mph`}
          subtitle="Posted corridor limit"
          icon={Gauge}
          tone="amber"
        />
        <KpiCard
          title="Avg Visibility"
          value={`${kpis.avg_visibility_km || 0} km`}
          subtitle="Mean atmospheric range"
          icon={Eye}
          tone="emerald"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ChartCard
          title="Severity Distribution"
          subtitle="Proportion of Slight, Serious, and Fatal records"
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.severity_distribution}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={92}
                  paddingAngle={3}
                >
                  {(data.severity_distribution || []).map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={SEVERITY_COLORS[entry.name] || "#64748b"}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [
                    `${Number(value).toLocaleString()} records`,
                    name,
                  ]}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Hourly Accident Pattern"
          subtitle="Accident frequency across 24 hours stacked by severity"
          className="lg:col-span-2"
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.hourly_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="hour" tick={{ fontSize: 11 }} interval={2} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="Slight"
                  stackId="1"
                  stroke={SEVERITY_COLORS.Slight}
                  fill={SEVERITY_COLORS.Slight}
                  fillOpacity={0.65}
                />
                <Area
                  type="monotone"
                  dataKey="Serious"
                  stackId="1"
                  stroke={SEVERITY_COLORS.Serious}
                  fill={SEVERITY_COLORS.Serious}
                  fillOpacity={0.75}
                />
                <Area
                  type="monotone"
                  dataKey="Fatal"
                  stackId="1"
                  stroke={SEVERITY_COLORS.Fatal}
                  fill={SEVERITY_COLORS.Fatal}
                  fillOpacity={0.85}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Weather Conditions vs Severity"
          subtitle="Impact of atmospheric conditions on crash outcomes"
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.weather_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="weather" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Slight" stackId="a" fill={SEVERITY_COLORS.Slight} />
                <Bar dataKey="Serious" stackId="a" fill={SEVERITY_COLORS.Serious} />
                <Bar
                  dataKey="Fatal"
                  stackId="a"
                  fill={SEVERITY_COLORS.Fatal}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Speed Limit vs Severity"
          subtitle="Distribution across posted speed zones"
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.speed_severity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="speed_limit" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Slight" stackId="a" fill={SEVERITY_COLORS.Slight} />
                <Bar dataKey="Serious" stackId="a" fill={SEVERITY_COLORS.Serious} />
                <Bar
                  dataKey="Fatal"
                  stackId="a"
                  fill={SEVERITY_COLORS.Fatal}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Charts Row 3 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Day of Week Distribution"
          subtitle="Weekly accident volume by severity"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.day_of_week_breakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Slight" stackId="a" fill={SEVERITY_COLORS.Slight} />
                <Bar dataKey="Serious" stackId="a" fill={SEVERITY_COLORS.Serious} />
                <Bar
                  dataKey="Fatal"
                  stackId="a"
                  fill={SEVERITY_COLORS.Fatal}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Vehicle Classification Breakdown"
          subtitle="Accidents by primary vehicle category"
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.vehicle_breakdown} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="vehicle_type"
                  tick={{ fontSize: 11 }}
                  width={110}
                />
                <Tooltip />
                <Legend />
                <Bar dataKey="Slight" stackId="a" fill={SEVERITY_COLORS.Slight} />
                <Bar dataKey="Serious" stackId="a" fill={SEVERITY_COLORS.Serious} />
                <Bar
                  dataKey="Fatal"
                  stackId="a"
                  fill={SEVERITY_COLORS.Fatal}
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Sample Records Table */}
      <ChartCard
        title="Dataset Explorer (Sample Records)"
        subtitle="Showing up to 40 filtered records from data/accidents.csv"
      >
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 font-semibold uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-3 py-2.5">ID</th>
                <th className="px-3 py-2.5">Date &amp; Time</th>
                <th className="px-3 py-2.5">Severity</th>
                <th className="px-3 py-2.5">Area</th>
                <th className="px-3 py-2.5">Road Type</th>
                <th className="px-3 py-2.5">Speed</th>
                <th className="px-3 py-2.5">Weather</th>
                <th className="px-3 py-2.5">Vehicle</th>
                <th className="px-3 py-2.5">Casualties</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {(data.sample_records || []).map((row) => (
                <tr key={row.accident_id} className="hover:bg-slate-50/80">
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-slate-700">
                    {row.accident_id}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                    {row.date} {row.time}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <SeverityBadge severity={row.severity} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                    {row.urban_or_rural}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                    {row.road_type}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                    {row.speed_limit} mph
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                    {row.weather_conditions}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                    {row.vehicle_type}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                    {row.number_of_casualties}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}
