"""Local API for the SIH26002 XGBoost transport-risk model.

Run from this folder: uvicorn api:app --host 127.0.0.1 --port 8000
"""
from pathlib import Path
from typing import Any

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
ARTIFACT = joblib.load(BASE_DIR / "xgboost_risk_level_model.joblib")
MODEL = ARTIFACT["model"]
LABELS = ARTIFACT["label_encoder"]
FEATURES = ARTIFACT["feature_columns"]

app = FastAPI(title="ORION SIH26002 Route Risk API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(127\.0\.0\.1|localhost):\d+",
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class RouteRiskRequest(BaseModel):
    origin: str = "Unknown"
    destination: str = "Unknown"
    origin_lat: float
    origin_lon: float
    destination_lat: float
    destination_lon: float
    distance_km: float = Field(ge=0)
    travel_time_hr: float = Field(ge=0)
    eta_min: float = Field(ge=0)
    cargo_type: str = "General"
    supply_priority: str = "Normal"
    values: dict[str, Any] = Field(default_factory=dict)


DEFAULTS: dict[str, Any] = {
    "origin_state": "Unknown", "destination_state": "Unknown", "road_type": "Highway",
    "road_condition": "Good", "weather_condition": "Clear", "incident_type": "None",
    "incident_severity": "None", "bridge_condition": "Good",
    "earthquake_transport_impact": "None", "verification_status": "UNVERIFIED",
    "slope_deg": 4, "elevation_m": 300, "rainfall_mm_24h": 0, "temperature_c": 25,
    "humidity_pct": 65, "wind_speed_kmph": 10, "soil_moisture_pct": 35,
    "forecast_disruption_risk_pct": 15, "past_landslides_12m": 0, "past_floods_12m": 0,
    "accidents_12m": 0, "bridge_capacity_tonnes": 20, "congestion_index": 0.3,
    "traffic_volume_vph": 400, "vehicle_speed_kmph": 45, "delay_min": 0,
    "cargo_quantity_units": 1, "current_stock_units": 100, "daily_consumption_units": 10,
    "forecast_3day_demand_units": 30, "shortage_flag": 0, "weather_risk": 15,
    "terrain_risk": 15, "road_condition_risk": 10, "incident_risk": 0, "traffic_risk": 15,
    "historical_risk": 10, "dynamic_risk_score": 15, "accessibility_score": 80,
    "earthquake_magnitude": 0, "earthquake_depth_km": 0, "pga_g": 0, "pgv_cm_s": 0,
    "wave_amplitude_mm": 0, "dominant_frequency_hz": 0, "ground_displacement_cm": 0,
    "wave_arrival_time_sec": 0, "route_safety_index": 85, "stock_days_remaining": 10,
    "estimated_fuel_liters": 20, "delivery_urgency_score": 30, "combined_transport_risk": 15,
}


@app.get("/health")
def health() -> dict[str, Any]:
    return {"status": "ok", "classes": list(LABELS.classes_), "features": len(FEATURES)}


@app.post("/predict-risk")
def predict_risk(request: RouteRiskRequest) -> dict[str, Any]:
    try:
        payload = {**DEFAULTS, **request.values, **request.model_dump(exclude={"values"})}
        row = {feature: payload.get(feature, DEFAULTS.get(feature, 0)) for feature in FEATURES}
        frame = pd.DataFrame([row], columns=FEATURES)
        prediction_id = int(MODEL.predict(frame)[0])
        probabilities = MODEL.predict_proba(frame)[0]
        label = str(LABELS.inverse_transform([prediction_id])[0])
        decision = {"Low": "Use route", "Medium": "Use with caution", "High": "Consider an alternative", "Critical": "Do not use route"}.get(label, "Review route")
        return {"risk_level": label, "decision": decision, "probabilities": {str(name): round(float(value), 4) for name, value in zip(LABELS.classes_, probabilities)}}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Risk prediction failed: {exc}") from exc
