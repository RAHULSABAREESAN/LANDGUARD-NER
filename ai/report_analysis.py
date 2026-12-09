"""Hugging Face integration boundary with deterministic fallback for offline demos."""
import re

def analyze_report(description: str) -> dict[str, str]:
    text = description.lower()
    incident = 'other'
    for name, words in {'landslide': ('landslide', 'rocks', 'boulder'), 'flood': ('flood', 'waterlogged'), 'road_damage': ('pothole', 'damage'), 'accident': ('accident', 'crash')}.items():
        if any(word in text for word in words): incident = name; break
    severity = 'critical' if any(word in text for word in ('blocked', 'impassable', 'buried')) else 'high' if any(word in text for word in ('heavy', 'danger', 'fall')) else 'moderate'
    status = 'blocked' if re.search(r'blocked|impassable', text) else 'partially_accessible'
    return {'incident': incident, 'severity': severity, 'road_status': status}
