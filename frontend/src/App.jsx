import React, { useEffect, useState } from "react";
import { fetchHealth } from "./api/client";
import Sidebar from "./components/Sidebar";
import BatchPredictPage from "./pages/BatchPredictPage";
import ModelMetricsPage from "./pages/ModelMetricsPage";
import OverviewPage from "./pages/OverviewPage";
import PredictPage from "./pages/PredictPage";

export default function App() {
  const [activeTab, setActiveTab] = useState("overview");
  const [health, setHealth] = useState(null);

  const loadHealth = () => {
    fetchHealth()
      .then((res) => setHealth(res))
      .catch(() => setHealth({ status: "offline" }));
  };

  useEffect(() => {
    loadHealth();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <Sidebar activeTab={activeTab} onSelectTab={setActiveTab} health={health} />

      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          {activeTab === "overview" && <OverviewPage />}
          {activeTab === "predict" && <PredictPage />}
          {activeTab === "batch" && <BatchPredictPage />}
          {activeTab === "metrics" && (
            <ModelMetricsPage onDatasetUpdated={loadHealth} />
          )}
        </div>
      </main>
    </div>
  );
}
