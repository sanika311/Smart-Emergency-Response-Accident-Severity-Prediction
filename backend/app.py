"""Flask REST API for Road Accident Data Analysis & Severity Prediction."""

from __future__ import annotations

from io import BytesIO, StringIO
import json
from pathlib import Path
from typing import Any

from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
import joblib
import pandas as pd

from generate_dataset import (
    DAY_NAMES,
    DEFAULT_OUTPUT_PATH,
    generate_and_save_dataset,
)
from pdf_report import build_summary_pdf
from train_model import (
    CLASS_LABELS,
    DEFAULT_METRICS_PATH,
    DEFAULT_PIPELINE_PATH,
    FEATURE_DEFAULTS,
    prepare_features,
    train_and_evaluate,
)

app = Flask(__name__)
CORS(app)

_STATE: dict[str, Any] = {
    "df": None,
    "pipeline": None,
    "metrics": None,
}


def _ensure_artifacts(force_reload: bool = False) -> None:
    """Load dataset, ML pipeline, and metrics into memory, generating if absent."""
    if not DEFAULT_OUTPUT_PATH.exists():
        generate_and_save_dataset(num_rows=25000, output_path=DEFAULT_OUTPUT_PATH)

    if not DEFAULT_PIPELINE_PATH.exists() or not DEFAULT_METRICS_PATH.exists():
        train_and_evaluate(
            data_path=DEFAULT_OUTPUT_PATH,
            pipeline_path=DEFAULT_PIPELINE_PATH,
            metrics_path=DEFAULT_METRICS_PATH,
        )

    if force_reload or _STATE["df"] is None:
        _STATE["df"] = pd.read_csv(DEFAULT_OUTPUT_PATH)
    if force_reload or _STATE["pipeline"] is None:
        _STATE["pipeline"] = joblib.load(DEFAULT_PIPELINE_PATH)
    if force_reload or _STATE["metrics"] is None:
        _STATE["metrics"] = json.loads(DEFAULT_METRICS_PATH.read_text(encoding="utf-8"))


def _apply_filters(df: pd.DataFrame, args: Any) -> pd.DataFrame:
    """Filter dataset by optional query parameters."""
    filtered = df
    for param, col in [
        ("weather", "weather_conditions"),
        ("urban_or_rural", "urban_or_rural"),
        ("road_type", "road_type"),
        ("severity", "severity"),
    ]:
        val = args.get(param, "").strip()
        if val and val.lower() != "all":
            filtered = filtered[filtered[col].astype(str) == val]
    return filtered


def _compute_analytics_summary(df: pd.DataFrame, full_df: pd.DataFrame) -> dict[str, Any]:
    """Compute KPI metrics and chart aggregations for the React dashboard."""
    total = int(len(df))
    if total == 0:
        return {
            "kpis": {
                "total_accidents": 0,
                "total_casualties": 0,
                "avg_speed_limit": 0,
                "avg_visibility_km": 0,
                "high_severity_rate": 0,
            },
            "severity_distribution": [],
            "hourly_trend": [],
            "weather_breakdown": [],
            "road_type_breakdown": [],
            "day_of_week_breakdown": [],
            "speed_severity": [],
            "vehicle_breakdown": [],
            "filter_options": _get_filter_options(full_df),
            "sample_records": [],
        }

    sev_counts = df["severity"].value_counts()
    severity_distribution = [
        {
            "name": lbl,
            "count": int(sev_counts.get(lbl, 0)),
            "percentage": round(float(sev_counts.get(lbl, 0)) / total * 100, 1),
        }
        for lbl in CLASS_LABELS
    ]

    high_sev_count = int(sev_counts.get("Serious", 0) + sev_counts.get("Fatal", 0))
    kpis = {
        "total_accidents": total,
        "total_casualties": int(df["number_of_casualties"].sum()),
        "avg_speed_limit": round(float(df["speed_limit"].mean()), 1),
        "avg_visibility_km": round(float(df["visibility_km"].mean()), 1),
        "high_severity_rate": round(high_sev_count / total * 100, 1),
    }

    hourly_ct = pd.crosstab(df["hour"], df["severity"]).reindex(
        index=range(24), columns=CLASS_LABELS, fill_value=0
    )
    hourly_trend = [
        {
            "hour": f"{int(h):02d}:00",
            "Slight": int(row["Slight"]),
            "Serious": int(row["Serious"]),
            "Fatal": int(row["Fatal"]),
            "total": int(row.sum()),
        }
        for h, row in hourly_ct.iterrows()
    ]

    weather_ct = pd.crosstab(df["weather_conditions"], df["severity"]).reindex(
        columns=CLASS_LABELS, fill_value=0
    )
    weather_breakdown = [
        {
            "weather": str(w),
            "Slight": int(row["Slight"]),
            "Serious": int(row["Serious"]),
            "Fatal": int(row["Fatal"]),
            "total": int(row.sum()),
        }
        for w, row in weather_ct.iterrows()
    ]
    weather_breakdown.sort(key=lambda x: x["total"], reverse=True)

    road_ct = pd.crosstab(df["road_type"], df["severity"]).reindex(
        columns=CLASS_LABELS, fill_value=0
    )
    road_type_breakdown = []
    for r, row in road_ct.iterrows():
        row_total = int(row.sum())
        high_rate = round((int(row["Serious"]) + int(row["Fatal"])) / max(row_total, 1) * 100, 1)
        road_type_breakdown.append(
            {
                "road_type": str(r),
                "total": row_total,
                "serious_fatal_rate": high_rate,
            }
        )
    road_type_breakdown.sort(key=lambda x: x["total"], reverse=True)

    day_ct = pd.crosstab(df["day_of_week"], df["severity"]).reindex(
        index=DAY_NAMES, columns=CLASS_LABELS, fill_value=0
    )
    day_of_week_breakdown = [
        {
            "day": str(d)[:3],
            "Slight": int(row["Slight"]),
            "Serious": int(row["Serious"]),
            "Fatal": int(row["Fatal"]),
            "total": int(row.sum()),
        }
        for d, row in day_ct.iterrows()
    ]

    speed_ct = pd.crosstab(df["speed_limit"], df["severity"]).reindex(
        columns=CLASS_LABELS, fill_value=0
    )
    speed_severity = [
        {
            "speed_limit": f"{int(spd)} mph",
            "Slight": int(row["Slight"]),
            "Serious": int(row["Serious"]),
            "Fatal": int(row["Fatal"]),
        }
        for spd, row in speed_ct.sort_index().iterrows()
    ]

    veh_ct = pd.crosstab(df["vehicle_type"], df["severity"]).reindex(
        columns=CLASS_LABELS, fill_value=0
    )
    vehicle_breakdown = [
        {
            "vehicle_type": str(v),
            "Slight": int(row["Slight"]),
            "Serious": int(row["Serious"]),
            "Fatal": int(row["Fatal"]),
            "total": int(row.sum()),
        }
        for v, row in veh_ct.iterrows()
    ]
    vehicle_breakdown.sort(key=lambda x: x["total"], reverse=True)

    sample_records = df.head(40).to_dict(orient="records")

    return {
        "kpis": kpis,
        "severity_distribution": severity_distribution,
        "hourly_trend": hourly_trend,
        "weather_breakdown": weather_breakdown,
        "road_type_breakdown": road_type_breakdown,
        "day_of_week_breakdown": day_of_week_breakdown,
        "speed_severity": speed_severity,
        "vehicle_breakdown": vehicle_breakdown,
        "filter_options": _get_filter_options(full_df),
        "sample_records": sample_records,
    }


def _get_filter_options(df: pd.DataFrame) -> dict[str, list[str]]:
    return {
        "weather": sorted(df["weather_conditions"].dropna().unique().tolist()),
        "urban_or_rural": sorted(df["urban_or_rural"].dropna().unique().tolist()),
        "road_type": sorted(df["road_type"].dropna().unique().tolist()),
        "severity": CLASS_LABELS,
    }


def _explain_risk_factors(record: dict[str, Any]) -> list[str]:
    """Generate interpretable risk factor callouts for a single prediction input."""
    factors: list[str] = []
    speed = float(record.get("speed_limit", 30))
    vis = float(record.get("visibility_km", 10))
    casualties = int(record.get("number_of_casualties", 1))
    light = str(record.get("light_conditions", ""))
    surface = str(record.get("road_surface", ""))
    vehicle = str(record.get("vehicle_type", ""))
    area = str(record.get("urban_or_rural", ""))

    if speed >= 60:
        factors.append(f"High speed limit ({int(speed)} mph) significantly elevates impact energy.")
    if light == "Darkness - no lighting":
        factors.append("Unlit night-time road conditions reduce reaction time.")
    if vis < 4.0:
        factors.append(f"Low visibility ({vis} km) increases collision severity risk.")
    if surface in {"Frost or ice", "Flood", "Snow"}:
        factors.append(f"Hazardous road surface ({surface}) impairs braking distance.")
    if vehicle in {"Motorcycle", "Bicycle", "Heavy Goods (HGV)"}:
        factors.append(f"Vehicle profile ({vehicle}) carries higher injury exposure.")
    if casualties >= 3:
        factors.append(f"Multiple casualties involved ({casualties}) correlates with higher severity.")
    if area == "Rural":
        factors.append("Rural corridor typically involves higher speeds and longer EMS response.")

    if not factors:
        factors.append("Moderate operating conditions with no extreme environmental risk flags.")
    return factors


@app.route("/api/health", methods=["GET"])
def health_check() -> Any:
    _ensure_artifacts()
    return jsonify(
        {
            "status": "ok",
            "dataset_rows": int(len(_STATE["df"])),
            "model_loaded": _STATE["pipeline"] is not None,
            "model_name": _STATE["metrics"].get("model_name", "Random Forest Classifier"),
        }
    )


@app.route("/api/analytics", methods=["GET"])
def get_analytics() -> Any:
    _ensure_artifacts()
    full_df: pd.DataFrame = _STATE["df"]
    filtered = _apply_filters(full_df, request.args)
    return jsonify(_compute_analytics_summary(filtered, full_df))


@app.route("/api/model/metrics", methods=["GET"])
def get_model_metrics() -> Any:
    _ensure_artifacts()
    return jsonify(_STATE["metrics"])


@app.route("/api/predict", methods=["POST"])
def predict_single() -> Any:
    _ensure_artifacts()
    payload = request.get_json(silent=True) or {}
    merged = {**FEATURE_DEFAULTS, **payload}
    input_df = prepare_features(pd.DataFrame([merged]))

    pipeline = _STATE["pipeline"]
    pred = str(pipeline.predict(input_df)[0])
    proba = pipeline.predict_proba(input_df)[0]
    classes = list(pipeline.classes_)

    probabilities = {
        lbl: round(float(proba[classes.index(lbl)]) * 100, 1)
        for lbl in CLASS_LABELS
    }

    return jsonify(
        {
            "predicted_severity": pred,
            "confidence": probabilities.get(pred, 0.0),
            "probabilities": probabilities,
            "risk_factors": _explain_risk_factors(merged),
        }
    )


@app.route("/api/predict/batch", methods=["POST"])
def predict_batch() -> Any:
    _ensure_artifacts()
    if "file" not in request.files:
        return jsonify({"error": "No CSV file uploaded under field 'file'."}), 400

    uploaded = request.files["file"]
    if not uploaded.filename:
        return jsonify({"error": "Empty filename."}), 400

    try:
        raw_bytes = uploaded.read()
        batch_df = pd.read_csv(BytesIO(raw_bytes))
    except Exception as exc:  # noqa: BLE001
        return jsonify({"error": f"Failed to parse CSV file: {exc}"}), 400

    if batch_df.empty:
        return jsonify({"error": "Uploaded CSV file contains no rows."}), 400

    max_rows = 10000
    truncated = len(batch_df) > max_rows
    work_df = batch_df.head(max_rows).copy()

    features_df = prepare_features(work_df)
    pipeline = _STATE["pipeline"]
    preds = pipeline.predict(features_df)
    probas = pipeline.predict_proba(features_df)
    classes = list(pipeline.classes_)

    class_idx = {lbl: classes.index(lbl) for lbl in CLASS_LABELS}
    confidences = [
        round(float(probas[i, class_idx[str(p)]]) * 100, 1)
        for i, p in enumerate(preds)
    ]

    result_df = work_df.copy()
    result_df["predicted_severity"] = preds
    result_df["confidence_pct"] = confidences

    counts = pd.Series(preds).value_counts()
    total = int(len(result_df))
    summary = [
        {
            "name": lbl,
            "count": int(counts.get(lbl, 0)),
            "percentage": round(int(counts.get(lbl, 0)) / total * 100, 1),
        }
        for lbl in CLASS_LABELS
    ]

    csv_buffer = StringIO()
    result_df.to_csv(csv_buffer, index=False)

    return jsonify(
        {
            "total_processed": total,
            "truncated": truncated,
            "summary": summary,
            "preview_rows": result_df.head(200).fillna("").to_dict(orient="records"),
            "columns": list(result_df.columns),
            "csv_export": csv_buffer.getvalue(),
        }
    )


@app.route("/api/export/csv", methods=["GET"])
def export_dataset_csv() -> Any:
    _ensure_artifacts()
    full_df: pd.DataFrame = _STATE["df"]
    filtered = _apply_filters(full_df, request.args)

    csv_bytes = filtered.to_csv(index=False).encode("utf-8")
    return send_file(
        BytesIO(csv_bytes),
        mimetype="text/csv",
        as_attachment=True,
        download_name="accidents_export.csv",
    )


@app.route("/api/report/pdf", methods=["GET"])
def export_pdf_report() -> Any:
    _ensure_artifacts()
    full_df: pd.DataFrame = _STATE["df"]
    filtered = _apply_filters(full_df, request.args)
    summary = _compute_analytics_summary(filtered, full_df)
    pdf_bytes = build_summary_pdf(summary, _STATE["metrics"])

    return send_file(
        BytesIO(pdf_bytes),
        mimetype="application/pdf",
        as_attachment=True,
        download_name="accident_severity_summary_report.pdf",
    )


@app.route("/api/dataset/regenerate", methods=["POST"])
def regenerate_dataset() -> Any:
    payload = request.get_json(silent=True) or {}
    rows = int(payload.get("rows", 25000))
    rows = max(1000, min(rows, 150000))

    generate_and_save_dataset(num_rows=rows, output_path=DEFAULT_OUTPUT_PATH)
    metrics = train_and_evaluate(
        data_path=DEFAULT_OUTPUT_PATH,
        pipeline_path=DEFAULT_PIPELINE_PATH,
        metrics_path=DEFAULT_METRICS_PATH,
    )
    _ensure_artifacts(force_reload=True)
    return jsonify(
        {
            "message": f"Generated {rows:,} records and retrained model successfully.",
            "metrics": metrics,
        }
    )


if __name__ == "__main__":
    _ensure_artifacts()
    app.run(host="0.0.0.0", port=5000, debug=True)
