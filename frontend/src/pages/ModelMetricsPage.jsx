import React, { useEffect, useState } from "react";
import { Award, CheckCircle, Database, RefreshCw, Target } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchModelMetrics, regenerateDataset } from "../api/client";
import ChartCard from "../components/ChartCard";
import KpiCard from "../components/KpiCard";

export default function ModelMetricsPage({ onDatasetUpdated }) {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retraining, setRetraining] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [selectedRows, setSelectedRows] = useState(25000);

  const loadMetrics = () => {
    setLoading(true);
    fetchModelMetrics()
      .then((res) => setMetrics(res))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMetrics();
  }, []);

  const handleRegenerate = async () => {
    setRetraining(true);
    setStatusMessage("");
    try {
      const res = await regenerateDataset(selectedRows);
      setMetrics(res.metrics);
      setStatusMessage(res.message);
      if (onDatasetUpdated) onDatasetUpdated();
    } catch {
      setStatusMessage("Failed to regenerate dataset and retrain model.");
    } finally {
      setRetraining(false);
    }
  };

  if (loading || !metrics) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500">
        Loading model evaluation metrics...
      </div>
    );
  }

  const labels = metrics.class_labels || ["Slight", "Serious", "Fatal"];
  const cm = metrics.confusion_matrix || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Model Evaluation &amp; Dataset Manager
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {metrics.model_name} evaluated on {metrics.test_rows?.toLocaleString()} held-out test records (80/20 stratified split).
          </p>
        </div>
      </div>

      {/* Classification Metric KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          title="Test Accuracy"
          value={`${metrics.accuracy}%`}
          subtitle="Overall test set accuracy"
          icon={Target}
          tone="blue"
        />
        <KpiCard
          title="Weighted Precision"
          value={`${metrics.precision_weighted}%`}
          subtitle={`Macro: ${metrics.precision_macro}%`}
          icon={CheckCircle}
          tone="emerald"
        />
        <KpiCard
          title="Weighted Recall"
          value={`${metrics.recall_weighted}%`}
          subtitle={`Macro: ${metrics.recall_macro}%`}
          icon={Award}
          tone="indigo"
        />
        <KpiCard
          title="Weighted F1-Score"
          value={`${metrics.f1_weighted}%`}
          subtitle={`Macro: ${metrics.f1_macro}%`}
          icon={Award}
          tone="amber"
        />
        <KpiCard
          title="ROC-AUC (OvR)"
          value={`${metrics.roc_auc_weighted}%`}
          subtitle={`Total rows: ${metrics.dataset_rows?.toLocaleString()}`}
          icon={Database}
          tone="rose"
        />
      </div>

      {/* Confusion Matrix + Per-Class Report */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard
          title="Confusion Matrix (Test Set)"
          subtitle="Rows = Actual Severity, Columns = Predicted Severity"
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center text-sm">
              <thead>
                <tr>
                  <th className="p-2 text-left text-xs font-semibold uppercase text-slate-500">
                    Actual \ Pred
                  </th>
                  {labels.map((lbl) => (
                    <th
                      key={lbl}
                      className="p-2 text-xs font-semibold uppercase text-slate-700"
                    >
                      {lbl}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cm.map((row, rIdx) => {
                  const rowSum = row.reduce((a, b) => a + b, 0) || 1;
                  return (
                    <tr key={labels[rIdx]}>
                      <td className="p-2 text-left text-xs font-semibold text-slate-700">
                        {labels[rIdx]}
                      </td>
                      {row.map((val, cIdx) => {
                        const isDiag = rIdx === cIdx;
                        const pct = Math.round((val / rowSum) * 100);
                        return (
                          <td key={cIdx} className="p-1.5">
                            <div
                              className={`rounded-xl border px-3 py-3 ${
                                isDiag
                                  ? "border-blue-200 bg-blue-50 text-blue-900"
                                  : "border-slate-200 bg-slate-50 text-slate-700"
                              }`}
                            >
                              <div className="text-base font-bold">
                                {val.toLocaleString()}
                              </div>
                              <div className="text-[11px] opacity-75">{pct}%</div>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </ChartCard>

        <ChartCard
          title="Per-Class Classification Metrics"
          subtitle="Precision, recall, F1-score, and support for each severity class"
        >
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Precision</th>
                  <th className="px-4 py-3">Recall</th>
                  <th className="px-4 py-3">F1-Score</th>
                  <th className="px-4 py-3">Support</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(metrics.per_class || []).map((row) => (
                  <tr key={row.label} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {row.label}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{row.precision}%</td>
                    <td className="px-4 py-3 text-slate-700">{row.recall}%</td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {row.f1_score}%
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {row.support.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>
      </div>

      {/* Feature Importance Chart */}
      <ChartCard
        title="Top Feature Importances"
        subtitle="Aggregated Random Forest split importance across encoded features (%)"
      >
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={metrics.feature_importances || []}
              layout="vertical"
              margin={{ left: 40, right: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" tick={{ fontSize: 11 }} unit="%" />
              <YAxis
                type="category"
                dataKey="label"
                tick={{ fontSize: 11 }}
                width={140}
              />
              <Tooltip formatter={(val) => [`${val}%`, "Importance"]} />
              <Bar dataKey="importance" fill="#2563eb" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Dataset Scale & Retrain Trigger */}
      <ChartCard
        title="Synthetic Dataset Generator & Retraining"
        subtitle="Generate 25,000 records (lightweight default) or 120,000 records (full Part 6 specification) and retrain the pipeline"
      >
        <div className="flex flex-wrap items-center gap-4">
          <select
            value={selectedRows}
            onChange={(e) => setSelectedRows(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
          >
            <option value={25000}>25,000 records (Fast &amp; GitHub-friendly)</option>
            <option value={120000}>120,000 records (Full Part 6 Scale)</option>
          </select>

          <button
            type="button"
            onClick={handleRegenerate}
            disabled={retraining}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${retraining ? "animate-spin" : ""}`} />
            {retraining ? "Generating & Training..." : "Regenerate Dataset & Retrain"}
          </button>

          {statusMessage && (
            <span className="text-sm font-medium text-emerald-700">
              {statusMessage}
            </span>
          )}
        </div>
      </ChartCard>
    </div>
  );
}
