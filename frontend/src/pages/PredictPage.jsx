import React, { useState } from "react";
import { AlertCircle, CheckCircle2, ShieldAlert, Sparkles } from "lucide-react";
import { predictSingle } from "../api/client";
import ChartCard from "../components/ChartCard";
import SeverityBadge from "../components/SeverityBadge";

const INITIAL_FORM = {
  day_of_week: "Friday",
  hour: 17,
  urban_or_rural: "Urban",
  road_type: "Single carriageway",
  speed_limit: 30,
  junction_type: "Crossroads",
  weather_conditions: "Fine",
  road_surface: "Dry",
  light_conditions: "Daylight",
  traffic_density: "High",
  vehicle_type: "Car",
  number_of_vehicles: 2,
  number_of_casualties: 1,
  driver_age: 34,
  visibility_km: 12.0,
  latitude: 51.52,
  longitude: -0.14,
};

const PRESETS = [
  {
    label: "Urban Rush Hour",
    values: {
      ...INITIAL_FORM,
      speed_limit: 30,
      weather_conditions: "Fine",
      road_surface: "Dry",
      light_conditions: "Daylight",
      vehicle_type: "Car",
      number_of_casualties: 1,
      visibility_km: 15.0,
    },
  },
  {
    label: "Foggy Rural Night",
    values: {
      ...INITIAL_FORM,
      hour: 23,
      urban_or_rural: "Rural",
      road_type: "Dual carriageway",
      speed_limit: 70,
      weather_conditions: "Fog or mist",
      road_surface: "Wet or damp",
      light_conditions: "Darkness - no lighting",
      traffic_density: "Low",
      vehicle_type: "Motorcycle",
      number_of_vehicles: 1,
      number_of_casualties: 2,
      driver_age: 21,
      visibility_km: 1.2,
    },
  },
  {
    label: "Icy Motorway Pileup",
    values: {
      ...INITIAL_FORM,
      hour: 2,
      urban_or_rural: "Rural",
      road_type: "Motorway",
      speed_limit: 70,
      weather_conditions: "Snowing",
      road_surface: "Frost or ice",
      light_conditions: "Darkness - no lighting",
      traffic_density: "Medium",
      vehicle_type: "Heavy Goods (HGV)",
      number_of_vehicles: 4,
      number_of_casualties: 4,
      driver_age: 72,
      visibility_km: 2.0,
    },
  },
];

const PROB_BAR_COLORS = {
  Slight: "bg-emerald-500",
  Serious: "bg-amber-500",
  Fatal: "bg-rose-500",
};

export default function PredictPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await predictSingle(form);
      setResult(res);
    } catch {
      setError("Prediction failed. Ensure the Flask backend is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Single Accident Severity Predictor
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Configure roadway, weather, and vehicle features to estimate severity probabilities.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setForm(preset.values)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-blue-500" />
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs xl:col-span-2"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SelectField
              label="Area Classification"
              value={form.urban_or_rural}
              onChange={(v) => handleChange("urban_or_rural", v)}
              options={["Urban", "Rural"]}
            />
            <SelectField
              label="Road Type"
              value={form.road_type}
              onChange={(v) => handleChange("road_type", v)}
              options={[
                "Single carriageway",
                "Dual carriageway",
                "Motorway",
                "Roundabout",
                "One way street",
                "Slip road",
              ]}
            />
            <SelectField
              label="Speed Limit (mph)"
              value={form.speed_limit}
              onChange={(v) => handleChange("speed_limit", Number(v))}
              options={[20, 30, 40, 50, 60, 70]}
            />
            <SelectField
              label="Weather Conditions"
              value={form.weather_conditions}
              onChange={(v) => handleChange("weather_conditions", v)}
              options={["Fine", "Raining", "Snowing", "Fog or mist", "High winds"]}
            />
            <SelectField
              label="Road Surface"
              value={form.road_surface}
              onChange={(v) => handleChange("road_surface", v)}
              options={["Dry", "Wet or damp", "Frost or ice", "Snow", "Flood"]}
            />
            <SelectField
              label="Light Conditions"
              value={form.light_conditions}
              onChange={(v) => handleChange("light_conditions", v)}
              options={[
                "Daylight",
                "Darkness - lights lit",
                "Darkness - no lighting",
                "Darkness - lighting unknown",
              ]}
            />
            <SelectField
              label="Traffic Density"
              value={form.traffic_density}
              onChange={(v) => handleChange("traffic_density", v)}
              options={["Low", "Medium", "High", "Very High"]}
            />
            <SelectField
              label="Junction Type"
              value={form.junction_type}
              onChange={(v) => handleChange("junction_type", v)}
              options={[
                "Not at junction",
                "T or staggered junction",
                "Crossroads",
                "Roundabout",
                "Slip road",
                "Private drive",
              ]}
            />
            <SelectField
              label="Vehicle Type"
              value={form.vehicle_type}
              onChange={(v) => handleChange("vehicle_type", v)}
              options={[
                "Car",
                "Motorcycle",
                "Van / Light Goods",
                "Heavy Goods (HGV)",
                "Bus / Coach",
                "Bicycle",
              ]}
            />
            <SelectField
              label="Day of Week"
              value={form.day_of_week}
              onChange={(v) => handleChange("day_of_week", v)}
              options={[
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
                "Sunday",
              ]}
            />
            <NumberField
              label="Hour of Day (0-23)"
              min={0}
              max={23}
              value={form.hour}
              onChange={(v) => handleChange("hour", Number(v))}
            />
            <NumberField
              label="Visibility (km)"
              min={0.2}
              max={20}
              step={0.1}
              value={form.visibility_km}
              onChange={(v) => handleChange("visibility_km", Number(v))}
            />
            <NumberField
              label="Vehicles Involved"
              min={1}
              max={10}
              value={form.number_of_vehicles}
              onChange={(v) => handleChange("number_of_vehicles", Number(v))}
            />
            <NumberField
              label="Casualties Recorded"
              min={1}
              max={15}
              value={form.number_of_casualties}
              onChange={(v) => handleChange("number_of_casualties", Number(v))}
            />
            <NumberField
              label="Driver Age"
              min={18}
              max={95}
              value={form.driver_age}
              onChange={(v) => handleChange("driver_age", Number(v))}
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
            >
              <ShieldAlert className="h-4 w-4" />
              {loading ? "Running Model..." : "Predict Severity"}
            </button>
          </div>
        </form>

        <ChartCard
          title="Prediction Result"
          subtitle="Classifier output and probability distribution"
          className="h-fit"
        >
          {!result ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-sm text-slate-500">
              Submit accident parameters or choose a preset scenario to view the predicted severity.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Predicted Category
                  </p>
                  <div className="mt-2">
                    <SeverityBadge severity={result.predicted_severity} size="lg" />
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Confidence
                  </p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {result.confidence}%
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Class Probabilities
                </h4>
                {["Slight", "Serious", "Fatal"].map((cls) => {
                  const pct = result.probabilities?.[cls] ?? 0;
                  return (
                    <div key={cls} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium text-slate-700">
                        <span>{cls}</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all ${PROB_BAR_COLORS[cls]}`}
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2.5 border-t border-slate-100 pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Key Risk Factors
                </h4>
                <ul className="space-y-2 text-xs text-slate-600">
                  {(result.risk_factors || []).map((factor, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      {result.predicted_severity === "Slight" ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                      )}
                      <span>{factor}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </ChartCard>
      </div>
    </div>
  );
}

function SelectField({ label, value, onChange, options }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-slate-700">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </label>
  );
}

function NumberField({ label, value, onChange, min, max, step = 1 }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-slate-700">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
      />
    </label>
  );
}
