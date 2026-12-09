export type RouteRiskPrediction = { riskLevel: 'Low' | 'Medium' | 'High' | 'Critical'; decision: string; source: 'ml-model' | 'estimate' }

export async function predictRouteRisk(input: { sourceName: string; destinationName: string; source: [number, number]; destination: [number, number]; distanceKm: number; etaMinutes: number; cargoType?: string; priority?: string; weather?: { temperature: number; forecastRain: number; wind: number; weatherSummary: string; rainProbability: number } }): Promise<RouteRiskPrediction> {
  const weatherRisk = Math.min(100, Math.round(input.weather ? input.weather.forecastRain * 3 + input.weather.rainProbability * .4 + Math.max(0, input.weather.wind - 30) * 1.5 : 15))
  const payload = { origin: input.sourceName, destination: input.destinationName, origin_lat: input.source[0], origin_lon: input.source[1], destination_lat: input.destination[0], destination_lon: input.destination[1], distance_km: input.distanceKm, travel_time_hr: input.etaMinutes / 60, eta_min: input.etaMinutes, cargo_type: input.cargoType || 'General', supply_priority: input.priority || 'Normal', values: { weather_condition: input.weather?.weatherSummary ?? 'Clear', rainfall_mm_24h: input.weather?.forecastRain ?? 0, temperature_c: input.weather?.temperature ?? 25, wind_speed_kmph: input.weather?.wind ?? 10, forecast_disruption_risk_pct: weatherRisk, weather_risk: weatherRisk, dynamic_risk_score: weatherRisk } }
  try {
    const response = await fetch(`${import.meta.env.VITE_RISK_API_URL ?? 'http://127.0.0.1:8000'}/predict-risk`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    if (!response.ok) throw new Error('Risk API unavailable')
    const result = await response.json() as { risk_level: RouteRiskPrediction['riskLevel']; decision: string }
    return { riskLevel: result.risk_level, decision: result.decision, source: 'ml-model' }
  } catch {
    const weatherRisk = input.weather ? input.weather.forecastRain * 3 + input.weather.rainProbability * .4 + Math.max(0, input.weather.wind - 30) * 1.5 : 0
    const riskLevel: RouteRiskPrediction['riskLevel'] = weatherRisk >= 70 || input.distanceKm > 700 ? 'High' : weatherRisk >= 35 || input.distanceKm > 350 ? 'Medium' : 'Low'
    return { riskLevel, decision: riskLevel === 'High' ? 'Consider an alternative route' : riskLevel === 'Medium' ? 'Use with caution' : 'Use route', source: 'estimate' }
  }
}
