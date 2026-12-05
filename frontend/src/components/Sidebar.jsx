import React from "react";
import {
  Activity,
  BarChart3,
  FileSpreadsheet,
  Gauge,
  ShieldAlert,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "overview", label: "Analytics Overview", icon: BarChart3 },
  { id: "predict", label: "Severity Predictor", icon: ShieldAlert },
  { id: "batch", label: "Batch CSV Prediction", icon: FileSpreadsheet },
  { id: "metrics", label: "Model & Dataset", icon: Gauge },
];

export default function Sidebar({ activeTab, onSelectTab, health }) {
  return (
    <aside className="flex w-full flex-col justify-between bg-slate-900 text-slate-100 lg:min-h-screen lg:w-64 lg:shrink-0">
      <div>
        <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold leading-snug tracking-tight text-white">
              Smart Emergency Response
            </h1>
            <p className="text-[11px] leading-tight text-slate-400">
              &amp; Accident Severity Prediction System
            </p>
          </div>
        </div>

        <nav className="flex flex-row gap-1 overflow-x-auto p-3 lg:flex-col">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                  isActive
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="hidden border-t border-slate-800 p-4 lg:block">
        <div className="rounded-xl bg-slate-800/80 p-3.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-300">API Status</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {health?.status === "ok" ? "Online" : "Connecting"}
            </span>
          </div>
          {health && (
            <div className="mt-2 space-y-1 text-slate-400">
              <p>Records: {health.dataset_rows?.toLocaleString()}</p>
              <p className="truncate">Model: {health.model_name}</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
