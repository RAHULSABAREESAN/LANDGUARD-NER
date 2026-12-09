"""Demo XGBoost disruption model. Synthetic data is intentionally labelled demo-only."""
from pathlib import Path
import json
import numpy as np
from xgboost import XGBClassifier

FEATURES = ['rainfall', 'temperature', 'elevation', 'historical_landslides', 'historical_floods', 'current_incidents', 'road_condition', 'month', 'traffic_level']

def synthetic_dataset(size: int = 500, seed: int = 42):
    rng = np.random.default_rng(seed)
    values = rng.uniform(0, 100, (size, len(FEATURES)))
    probability = (values[:, 0] * .25 + values[:, 3] * .2 + values[:, 4] * .2 + values[:, 5] * .15 + values[:, 6] * .2) / 100
    return values, (probability > .52).astype(int)

def train(output: str = 'ai/model.json') -> None:
    x, y = synthetic_dataset()
    model = XGBClassifier(n_estimators=80, max_depth=3, learning_rate=.08, eval_metric='logloss')
    model.fit(x, y)
    Path(output).parent.mkdir(parents=True, exist_ok=True)
    model.save_model(output)
    print(json.dumps({'dataset': 'synthetic demo data', 'samples': len(y), 'accuracy_note': 'Use validated regional history before production'}))

def predict(features: dict[str, float], model_path: str = 'ai/model.json') -> dict[str, object]:
    model = XGBClassifier(); model.load_model(model_path)
    probability = float(model.predict_proba([[features[name] for name in FEATURES]])[0][1])
    return {'risk_probability': round(probability, 3), 'risk_level': 'critical' if probability >= .8 else 'high' if probability >= .6 else 'moderate' if probability >= .35 else 'low'}

if __name__ == '__main__':
    train()
