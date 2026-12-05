"""Machine learning preprocessing, training, evaluation, and serialization pipeline."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from generate_dataset import DEFAULT_OUTPUT_PATH, generate_and_save_dataset

BACKEND_DIR = Path(__file__).resolve().parent
MODELS_DIR = BACKEND_DIR / "models"
DEFAULT_PIPELINE_PATH = MODELS_DIR / "severity_pipeline.joblib"
DEFAULT_METRICS_PATH = MODELS_DIR / "model_metrics.json"

CLASS_LABELS = ["Slight", "Serious", "Fatal"]

NUMERIC_FEATURES = [
    "number_of_vehicles",
    "number_of_casualties",
    "speed_limit",
    "driver_age",
    "visibility_km",
    "hour",
    "latitude",
    "longitude",
]

CATEGORICAL_FEATURES = [
    "day_of_week",
    "road_type",
    "weather_conditions",
    "road_surface",
    "light_conditions",
    "traffic_density",
    "junction_type",
    "urban_or_rural",
    "vehicle_type",
]

ALL_MODEL_FEATURES = NUMERIC_FEATURES + CATEGORICAL_FEATURES

FEATURE_DEFAULTS: dict[str, Any] = {
    "number_of_vehicles": 2,
    "number_of_casualties": 1,
    "speed_limit": 30,
    "driver_age": 36,
    "visibility_km": 10.0,
    "hour": 14,
    "latitude": 51.52,
    "longitude": -0.14,
    "day_of_week": "Wednesday",
    "road_type": "Single carriageway",
    "weather_conditions": "Fine",
    "road_surface": "Dry",
    "light_conditions": "Daylight",
    "traffic_density": "Medium",
    "junction_type": "Not at junction",
    "urban_or_rural": "Urban",
    "vehicle_type": "Car",
}


def prepare_features(df: pd.DataFrame) -> pd.DataFrame:
    """Ensure all expected model feature columns exist with proper types."""
    work = df.copy()
    if "hour" not in work.columns and "time" in work.columns:
        extracted = pd.to_numeric(
            work["time"].astype(str).str.split(":").str[0], errors="coerce"
        )
        work["hour"] = extracted

    for col, default_val in FEATURE_DEFAULTS.items():
        if col not in work.columns:
            work[col] = default_val

    for col in NUMERIC_FEATURES:
        work[col] = pd.to_numeric(work[col], errors="coerce")

    for col in CATEGORICAL_FEATURES:
        work[col] = work[col].astype("object").where(work[col].notna(), np.nan)

    return work[ALL_MODEL_FEATURES]


def build_training_pipeline() -> Pipeline:
    """Create the scikit-learn preprocessing + Random Forest classification pipeline."""
    numeric_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )

    categorical_transformer = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ]
    )

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", numeric_transformer, NUMERIC_FEATURES),
            ("cat", categorical_transformer, CATEGORICAL_FEATURES),
        ]
    )

    classifier = RandomForestClassifier(
        n_estimators=120,
        max_depth=15,
        min_samples_leaf=4,
        class_weight="balanced_subsample",
        random_state=42,
        n_jobs=-1,
    )

    return Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("classifier", classifier),
        ]
    )


def _aggregate_feature_importances(pipeline: Pipeline) -> list[dict[str, Any]]:
    """Aggregate one-hot encoded feature importances back to base feature names."""
    preprocessor = pipeline.named_steps["preprocessor"]
    classifier = pipeline.named_steps["classifier"]
    importances = classifier.feature_importances_

    cat_encoder = preprocessor.named_transformers_["cat"].named_steps["encoder"]
    cat_feature_names = cat_encoder.get_feature_names_out(CATEGORICAL_FEATURES)

    grouped: dict[str, float] = {col: 0.0 for col in ALL_MODEL_FEATURES}

    for idx, col in enumerate(NUMERIC_FEATURES):
        grouped[col] = float(importances[idx])

    offset = len(NUMERIC_FEATURES)
    for idx, encoded_name in enumerate(cat_feature_names):
        for base_col in CATEGORICAL_FEATURES:
            prefix = f"{base_col}_"
            if encoded_name.startswith(prefix):
                grouped[base_col] += float(importances[offset + idx])
                break

    ranked = sorted(grouped.items(), key=lambda item: item[1], reverse=True)
    return [
        {
            "feature": feat,
            "label": feat.replace("_", " ").title(),
            "importance": round(val * 100, 2),
        }
        for feat, val in ranked[:12]
    ]


def train_and_evaluate(
    data_path: Path | str | None = None,
    pipeline_path: Path | str | None = None,
    metrics_path: Path | str | None = None,
) -> dict[str, Any]:
    """Train the severity classifier, evaluate metrics, and persist artifacts."""
    csv_path = Path(data_path) if data_path else DEFAULT_OUTPUT_PATH
    if not csv_path.exists():
        generate_and_save_dataset(num_rows=25000, output_path=csv_path)

    df = pd.read_csv(csv_path)
    df = df.dropna(subset=["severity"]).copy()

    X = prepare_features(df)
    y = df["severity"].astype(str)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )

    pipeline = build_training_pipeline()
    pipeline.fit(X_train, y_train)

    y_pred = pipeline.predict(X_test)
    y_proba = pipeline.predict_proba(X_test)
    model_classes = list(pipeline.classes_)

    # Align probabilities with CLASS_LABELS order for multi-class ROC AUC
    col_indices = [model_classes.index(lbl) for lbl in CLASS_LABELS]
    y_proba_aligned = y_proba[:, col_indices]
    y_test_idx = np.array([CLASS_LABELS.index(lbl) for lbl in y_test])

    roc_auc = float(
        roc_auc_score(y_test_idx, y_proba_aligned, multi_class="ovr", average="weighted")
    )

    report = classification_report(
        y_test, y_pred, labels=CLASS_LABELS, output_dict=True, zero_division=0
    )
    cm = confusion_matrix(y_test, y_pred, labels=CLASS_LABELS).tolist()

    per_class = [
        {
            "label": label,
            "precision": round(float(report[label]["precision"]) * 100, 2),
            "recall": round(float(report[label]["recall"]) * 100, 2),
            "f1_score": round(float(report[label]["f1-score"]) * 100, 2),
            "support": int(report[label]["support"]),
        }
        for label in CLASS_LABELS
    ]

    metrics: dict[str, Any] = {
        "model_name": "Random Forest Classifier",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset_rows": int(len(df)),
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "class_labels": CLASS_LABELS,
        "accuracy": round(float(accuracy_score(y_test, y_pred)) * 100, 2),
        "precision_weighted": round(
            float(precision_score(y_test, y_pred, average="weighted", zero_division=0)) * 100,
            2,
        ),
        "recall_weighted": round(
            float(recall_score(y_test, y_pred, average="weighted", zero_division=0)) * 100,
            2,
        ),
        "f1_weighted": round(
            float(f1_score(y_test, y_pred, average="weighted", zero_division=0)) * 100,
            2,
        ),
        "precision_macro": round(
            float(precision_score(y_test, y_pred, average="macro", zero_division=0)) * 100,
            2,
        ),
        "recall_macro": round(
            float(recall_score(y_test, y_pred, average="macro", zero_division=0)) * 100,
            2,
        ),
        "f1_macro": round(
            float(f1_score(y_test, y_pred, average="macro", zero_division=0)) * 100,
            2,
        ),
        "roc_auc_weighted": round(roc_auc * 100, 2),
        "per_class": per_class,
        "confusion_matrix": cm,
        "feature_importances": _aggregate_feature_importances(pipeline),
    }

    target_pipeline = Path(pipeline_path) if pipeline_path else DEFAULT_PIPELINE_PATH
    target_metrics = Path(metrics_path) if metrics_path else DEFAULT_METRICS_PATH
    target_pipeline.parent.mkdir(parents=True, exist_ok=True)
    target_metrics.parent.mkdir(parents=True, exist_ok=True)

    joblib.dump(pipeline, target_pipeline, compress=3)
    target_metrics.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics


def main() -> None:
    parser = argparse.ArgumentParser(description="Train accident severity classifier.")
    parser.add_argument(
        "--data",
        type=str,
        default=str(DEFAULT_OUTPUT_PATH),
        help="Path to input CSV dataset.",
    )
    args = parser.parse_args()

    metrics = train_and_evaluate(data_path=args.data)
    print(
        f"Model trained on {metrics['dataset_rows']:,} rows | "
        f"Accuracy: {metrics['accuracy']}% | "
        f"Weighted F1: {metrics['f1_weighted']}% | "
        f"ROC-AUC: {metrics['roc_auc_weighted']}%"
    )


if __name__ == "__main__":
    main()
