import axios from "axios";

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
});

export function buildDownloadUrl(path, params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value && value !== "All") {
      search.set(key, value);
    }
  });
  const query = search.toString();
  return `${BASE_URL}${path}${query ? `?${query}` : ""}`;
}

export async function fetchHealth() {
  const { data } = await api.get("/api/health");
  return data;
}

export async function fetchAnalytics(filters = {}) {
  const { data } = await api.get("/api/analytics", { params: filters });
  return data;
}

export async function fetchModelMetrics() {
  const { data } = await api.get("/api/model/metrics");
  return data;
}

export async function predictSingle(payload) {
  const { data } = await api.post("/api/predict", payload);
  return data;
}

export async function predictBatch(file) {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post("/api/predict/batch", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function regenerateDataset(rows) {
  const { data } = await api.post("/api/dataset/regenerate", { rows }, { timeout: 180000 });
  return data;
}
