import React, { useState } from "react";
import { Download, FileSpreadsheet, UploadCloud } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { predictBatch } from "../api/client";
import ChartCard from "../components/ChartCard";
import KpiCard from "../components/KpiCard";
import SeverityBadge from "../components/SeverityBadge";

const SEVERITY_COLORS = {
  Slight: "#10b981",
  Serious: "#f59e0b",
  Fatal: "#ef4444",
};

export default function BatchPredictPage() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setError("");
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Please select a CSV file first.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await predictBatch(selectedFile);
      setResult(data);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          "Batch prediction failed. Check CSV format and backend connection."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadResults = () => {
    if (!result?.csv_export) return;
    const blob = new Blob([result.csv_export], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "batch_severity_predictions.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Batch CSV Severity Prediction
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Upload an accident CSV file (such as{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
            data/sample_batch.csv
          </code>
          ) to predict severity in bulk and export annotated results.
        </p>
      </div>

      {/* Upload Box */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 p-8 text-center">
          <UploadCloud className="h-10 w-10 text-blue-600" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            {selectedFile ? selectedFile.name : "Choose a CSV file to run batch inference"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Supports up to 10,000 rows per upload. Missing optional columns are imputed automatically.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <label className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50">
              Select CSV File
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={handleUpload}
              disabled={loading || !selectedFile}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              {loading ? "Predicting..." : "Run Batch Prediction"}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}
      </div>

      {result && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h3 className="text-lg font-semibold text-slate-900">
              Batch Results ({result.total_processed.toLocaleString()} rows processed)
            </h3>
            <button
              type="button"
              onClick={handleDownloadResults}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Download className="h-4 w-4" />
              Export Predictions CSV
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              title="Processed Records"
              value={result.total_processed.toLocaleString()}
              subtitle={result.truncated ? "Capped at 10,000 rows" : "All rows scored"}
              tone="blue"
            />
            {(result.summary || []).map((item) => (
              <KpiCard
                key={item.name}
                title={`Predicted ${item.name}`}
                value={item.count.toLocaleString()}
                subtitle={`${item.percentage}% of batch`}
                tone={
                  item.name === "Slight"
                    ? "emerald"
                    : item.name === "Serious"
                    ? "amber"
                    : "rose"
                }
              />
            ))}
          </div>

          <ChartCard
            title="Predicted Batch Severity Breakdown"
            subtitle="Distribution of predicted outcomes in uploaded CSV"
          >
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={result.summary}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {(result.summary || []).map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={SEVERITY_COLORS[entry.name] || "#64748b"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard
            title="Prediction Preview Table"
            subtitle="Showing up to 200 predicted rows"
          >
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 font-semibold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5">Row / ID</th>
                    <th className="px-3 py-2.5">Predicted Severity</th>
                    <th className="px-3 py-2.5">Confidence</th>
                    <th className="px-3 py-2.5">Speed</th>
                    <th className="px-3 py-2.5">Weather</th>
                    <th className="px-3 py-2.5">Light</th>
                    <th className="px-3 py-2.5">Vehicle</th>
                    <th className="px-3 py-2.5">Casualties</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {(result.preview_rows || []).map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-slate-700">
                        {row.accident_id || `#${idx + 1}`}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        <SeverityBadge severity={row.predicted_severity} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 font-semibold text-slate-800">
                        {row.confidence_pct}%
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                        {row.speed_limit} mph
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                        {row.weather_conditions}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                        {row.light_conditions}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                        {row.vehicle_type}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                        {row.number_of_casualties}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ChartCard>
        </>
      )}
    </div>
  );
}
