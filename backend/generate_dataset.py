"""Synthetic road accident dataset generator for the Accident Severity Prediction system."""

from __future__ import annotations

import argparse
from pathlib import Path
import numpy as np
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUTPUT_PATH = PROJECT_ROOT / "data" / "accidents.csv"

DAY_NAMES = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
]

HOUR_PROBABILITIES = np.array(
    [
        0.018, 0.013, 0.010, 0.009, 0.011, 0.018,
        0.032, 0.058, 0.075, 0.056, 0.048, 0.050,
        0.055, 0.056, 0.058, 0.064, 0.078, 0.085,
        0.068, 0.049, 0.036, 0.028, 0.022, 0.019,
    ],
    dtype=float,
)
HOUR_PROBABILITIES /= HOUR_PROBABILITIES.sum()

WEATHER_TYPES = ["Fine", "Raining", "Snowing", "Fog or mist", "High winds"]
WEATHER_PROBS = [0.64, 0.21, 0.04, 0.05, 0.06]

VEHICLE_TYPES = [
    "Car",
    "Motorcycle",
    "Van / Light Goods",
    "Heavy Goods (HGV)",
    "Bus / Coach",
    "Bicycle",
]
VEHICLE_PROBS = [0.62, 0.12, 0.10, 0.06, 0.04, 0.06]

JUNCTION_TYPES = [
    "Not at junction",
    "T or staggered junction",
    "Crossroads",
    "Roundabout",
    "Slip road",
    "Private drive",
]
JUNCTION_PROBS = [0.38, 0.25, 0.14, 0.11, 0.06, 0.06]

DATASET_COLUMNS = [
    "accident_id",
    "date",
    "time",
    "day_of_week",
    "latitude",
    "longitude",
    "severity",
    "number_of_vehicles",
    "number_of_casualties",
    "speed_limit",
    "road_type",
    "weather_conditions",
    "road_surface",
    "light_conditions",
    "traffic_density",
    "junction_type",
    "urban_or_rural",
    "driver_age",
    "vehicle_type",
    "visibility_km",
    "hour",
]


def _choose_road_surface(weather: np.ndarray, rng: np.random.Generator) -> np.ndarray:
    """Assign road surface conditions conditioned on weather."""
    n = len(weather)
    surface = np.empty(n, dtype=object)
    rand = rng.random(n)

    fine_mask = weather == "Fine"
    surface[fine_mask] = np.where(rand[fine_mask] < 0.90, "Dry", "Wet or damp")

    rain_mask = weather == "Raining"
    surface[rain_mask] = np.where(rand[rain_mask] < 0.88, "Wet or damp", "Flood")

    snow_mask = weather == "Snowing"
    surface[snow_mask] = np.where(rand[snow_mask] < 0.65, "Snow", "Frost or ice")

    fog_mask = weather == "Fog or mist"
    surface[fog_mask] = np.where(rand[fog_mask] < 0.65, "Wet or damp", "Frost or ice")

    wind_mask = weather == "High winds"
    surface[wind_mask] = np.where(rand[wind_mask] < 0.72, "Dry", "Wet or damp")
    return surface


def _choose_light_conditions(
    hours: np.ndarray,
    urban_or_rural: np.ndarray,
    rng: np.random.Generator,
) -> np.ndarray:
    """Assign lighting conditions based on hour of day and area classification."""
    n = len(hours)
    light = np.empty(n, dtype=object)
    day_mask = (hours >= 7) & (hours <= 18)
    light[day_mask] = "Daylight"

    night_mask = ~day_mask
    urban_night = night_mask & (urban_or_rural == "Urban")
    rural_night = night_mask & (urban_or_rural == "Rural")

    u_rand = rng.random(urban_night.sum())
    light[urban_night] = np.where(
        u_rand < 0.82,
        "Darkness - lights lit",
        np.where(u_rand < 0.94, "Darkness - no lighting", "Darkness - lighting unknown"),
    )

    r_rand = rng.random(rural_night.sum())
    light[rural_night] = np.where(
        r_rand < 0.25,
        "Darkness - lights lit",
        np.where(r_rand < 0.88, "Darkness - no lighting", "Darkness - lighting unknown"),
    )
    return light


def _choose_road_and_speed(
    urban_or_rural: np.ndarray,
    rng: np.random.Generator,
) -> tuple[np.ndarray, np.ndarray]:
    """Generate road types and speed limits conditioned on urban/rural area."""
    n = len(urban_or_rural)
    road_type = np.empty(n, dtype=object)
    speed_limit = np.empty(n, dtype=int)

    urban_mask = urban_or_rural == "Urban"
    rural_mask = ~urban_mask

    road_type[urban_mask] = rng.choice(
        ["Single carriageway", "Dual carriageway", "Roundabout", "One way street", "Slip road"],
        size=urban_mask.sum(),
        p=[0.56, 0.16, 0.15, 0.09, 0.04],
    )
    road_type[rural_mask] = rng.choice(
        ["Single carriageway", "Dual carriageway", "Motorway", "Roundabout", "Slip road"],
        size=rural_mask.sum(),
        p=[0.52, 0.22, 0.18, 0.04, 0.04],
    )

    speed_limit[urban_mask] = rng.choice(
        [20, 30, 40, 50],
        size=urban_mask.sum(),
        p=[0.18, 0.56, 0.19, 0.07],
    )
    speed_limit[rural_mask] = rng.choice(
        [40, 50, 60, 70],
        size=rural_mask.sum(),
        p=[0.12, 0.18, 0.44, 0.26],
    )

    motorway_mask = road_type == "Motorway"
    speed_limit[motorway_mask] = 70
    return road_type, speed_limit


def _compute_severity(df: pd.DataFrame, rng: np.random.Generator) -> np.ndarray:
    """Compute realistic severity labels from risk-factor interactions and stochastic noise."""
    risk = np.zeros(len(df), dtype=float)

    risk += (df["speed_limit"].to_numpy() - 30) * 0.032
    risk += np.where(df["urban_or_rural"] == "Rural", 0.45, 0.0)
    risk += np.where(df["light_conditions"] == "Darkness - no lighting", 0.72, 0.0)
    risk += np.where(df["light_conditions"] == "Darkness - lights lit", 0.18, 0.0)

    weather_risk = df["weather_conditions"].map(
        {
            "Fine": 0.0,
            "Raining": 0.30,
            "High winds": 0.35,
            "Snowing": 0.55,
            "Fog or mist": 0.70,
        }
    ).to_numpy()
    risk += weather_risk

    surface_risk = df["road_surface"].map(
        {
            "Dry": 0.0,
            "Wet or damp": 0.22,
            "Frost or ice": 0.62,
            "Snow": 0.50,
            "Flood": 0.65,
        }
    ).to_numpy()
    risk += surface_risk

    vehicle_risk = df["vehicle_type"].map(
        {
            "Car": 0.0,
            "Van / Light Goods": 0.10,
            "Bus / Coach": 0.15,
            "Heavy Goods (HGV)": 0.55,
            "Motorcycle": 0.78,
            "Bicycle": 0.68,
        }
    ).to_numpy()
    risk += vehicle_risk

    road_risk = df["road_type"].map(
        {
            "One way street": -0.15,
            "Roundabout": -0.10,
            "Single carriageway": 0.20,
            "Slip road": 0.25,
            "Dual carriageway": 0.42,
            "Motorway": 0.55,
        }
    ).to_numpy()
    risk += road_risk

    casualties = df["number_of_casualties"].to_numpy()
    vehicles = df["number_of_vehicles"].to_numpy()
    visibility = df["visibility_km"].to_numpy()
    age = df["driver_age"].to_numpy()
    hour = df["hour"].to_numpy()

    risk += np.clip(casualties - 1, 0, 6) * 0.62
    risk += np.clip(vehicles - 1, 0, 4) * 0.18
    risk += np.where(visibility < 3.0, 0.65, np.where(visibility < 7.0, 0.25, 0.0))
    risk += np.where((age < 23) | (age > 70), 0.35, 0.0)
    risk += np.where((hour >= 0) & (hour <= 4), 0.38, 0.0)

    # Controlled noise so predictions are realistic without being deterministic
    noise = rng.normal(0.0, 0.55, size=len(df))
    score = risk + noise

    fatal_threshold = np.quantile(score, 0.92)
    serious_threshold = np.quantile(score, 0.70)

    return np.where(
        score >= fatal_threshold,
        "Fatal",
        np.where(score >= serious_threshold, "Serious", "Slight"),
    )


def generate_accidents_dataframe(num_rows: int = 25000, seed: int = 42) -> pd.DataFrame:
    """Generate a structured synthetic accident dataset with realistic feature correlations."""
    if num_rows < 100:
        raise ValueError("num_rows must be at least 100")

    rng = np.random.default_rng(seed)

    start_ts = pd.Timestamp("2022-01-01").value // 10**9
    end_ts = pd.Timestamp("2025-12-31").value // 10**9
    random_days = rng.integers(start_ts, end_ts + 1, size=num_rows)
    dates = pd.to_datetime(random_days, unit="s")

    hours = rng.choice(np.arange(24), size=num_rows, p=HOUR_PROBABILITIES)
    minutes = rng.integers(0, 60, size=num_rows)
    times = [f"{h:02d}:{m:02d}" for h, m in zip(hours, minutes)]
    day_of_week = [DAY_NAMES[d] for d in dates.dayofweek]

    urban_or_rural = rng.choice(["Urban", "Rural"], size=num_rows, p=[0.64, 0.36])
    lat_base = np.where(urban_or_rural == "Urban", 51.52, 52.45)
    lon_base = np.where(urban_or_rural == "Urban", -0.14, -1.55)
    latitude = np.round(lat_base + rng.normal(0.0, 0.48, size=num_rows), 5)
    longitude = np.round(lon_base + rng.normal(0.0, 0.62, size=num_rows), 5)

    road_type, speed_limit = _choose_road_and_speed(urban_or_rural, rng)
    weather_conditions = rng.choice(WEATHER_TYPES, size=num_rows, p=WEATHER_PROBS)
    road_surface = _choose_road_surface(weather_conditions, rng)
    light_conditions = _choose_light_conditions(hours, urban_or_rural, rng)

    is_peak = ((hours >= 7) & (hours <= 9)) | ((hours >= 16) & (hours <= 18))
    traffic_density = np.empty(num_rows, dtype=object)
    peak_urban = is_peak & (urban_or_rural == "Urban")
    traffic_density[peak_urban] = rng.choice(
        ["Medium", "High", "Very High"], size=peak_urban.sum(), p=[0.20, 0.45, 0.35]
    )
    other_mask = ~peak_urban
    traffic_density[other_mask] = rng.choice(
        ["Low", "Medium", "High", "Very High"],
        size=other_mask.sum(),
        p=[0.32, 0.40, 0.21, 0.07],
    )

    junction_type = rng.choice(JUNCTION_TYPES, size=num_rows, p=JUNCTION_PROBS)
    driver_age = np.clip(rng.normal(38, 14, size=num_rows).astype(int), 18, 85)
    vehicle_type = rng.choice(VEHICLE_TYPES, size=num_rows, p=VEHICLE_PROBS)
    number_of_vehicles = np.clip(1 + rng.poisson(0.85, size=num_rows), 1, 6)

    base_vis = np.where(
        weather_conditions == "Fog or mist",
        rng.uniform(0.2, 2.5, size=num_rows),
        np.where(
            weather_conditions == "Snowing",
            rng.uniform(1.5, 6.0, size=num_rows),
            np.where(
                weather_conditions == "Raining",
                rng.uniform(4.0, 11.0, size=num_rows),
                rng.uniform(10.0, 20.0, size=num_rows),
            ),
        ),
    )
    night_penalty = np.where(light_conditions == "Daylight", 1.0, 0.72)
    visibility_km = np.round(np.clip(base_vis * night_penalty, 0.2, 20.0), 1)

    casualty_lambda = 0.25 + 0.32 * (number_of_vehicles - 1) + np.where(speed_limit >= 60, 0.35, 0.05)
    number_of_casualties = np.clip(1 + rng.poisson(casualty_lambda), 1, 8)

    df = pd.DataFrame(
        {
            "accident_id": [f"ACC-{i:06d}" for i in range(1, num_rows + 1)],
            "date": dates.strftime("%Y-%m-%d"),
            "time": times,
            "day_of_week": day_of_week,
            "latitude": latitude,
            "longitude": longitude,
            "severity": "Slight",
            "number_of_vehicles": number_of_vehicles,
            "number_of_casualties": number_of_casualties,
            "speed_limit": speed_limit,
            "road_type": road_type,
            "weather_conditions": weather_conditions,
            "road_surface": road_surface,
            "light_conditions": light_conditions,
            "traffic_density": traffic_density,
            "junction_type": junction_type,
            "urban_or_rural": urban_or_rural,
            "driver_age": driver_age,
            "vehicle_type": vehicle_type,
            "visibility_km": visibility_km,
            "hour": hours,
        }
    )

    df["severity"] = _compute_severity(df, rng)
    return df[DATASET_COLUMNS]


def generate_and_save_dataset(
    num_rows: int = 25000,
    output_path: Path | str | None = None,
    seed: int = 42,
) -> Path:
    """Generate the synthetic dataset and write it to CSV."""
    target = Path(output_path) if output_path else DEFAULT_OUTPUT_PATH
    target.parent.mkdir(parents=True, exist_ok=True)
    df = generate_accidents_dataframe(num_rows=num_rows, seed=seed)
    df.to_csv(target, index=False)
    return target


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate synthetic road accident dataset.")
    parser.add_argument(
        "--rows",
        type=int,
        default=25000,
        help="Number of synthetic records to generate (default: 25000; use 120000 for full scale).",
    )
    parser.add_argument(
        "--output",
        type=str,
        default=str(DEFAULT_OUTPUT_PATH),
        help="Output CSV path (default: data/accidents.csv).",
    )
    parser.add_argument("--seed", type=int, default=42, help="Random seed.")
    args = parser.parse_args()

    out_path = generate_and_save_dataset(
        num_rows=args.rows,
        output_path=args.output,
        seed=args.seed,
    )
    print(f"Generated {args.rows:,} accident records at: {out_path}")


if __name__ == "__main__":
    main()
