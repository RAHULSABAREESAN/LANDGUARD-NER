export type WeatherSnapshot = {
  temperature: number
  precipitation: number
  wind: number
  weatherCode: number
  weatherSummary: string
  forecastRain: number
  rainProbability: number
  fetchedAt: string
  demo: boolean
}

function weatherSummary(code: number) {
  if ([95, 96, 99].includes(code)) return 'Thunderstorm'
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow or hail'
  if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle'
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Rain'
  if ([45, 48].includes(code)) return 'Fog'
  if ([1, 2, 3].includes(code)) return 'Partly cloudy'
  return 'Clear'
}

export async function getWeather(latitude: number, longitude: number): Promise<WeatherSnapshot> {
  const baseUrl = import.meta.env.VITE_OPEN_METEO_BASE_URL ?? 'https://api.open-meteo.com'
  try {
    const response = await fetch(`${baseUrl}/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,precipitation,wind_speed_10m,weather_code&daily=precipitation_sum,precipitation_probability_max&forecast_days=1&timezone=auto`)
    if (!response.ok) throw new Error('Weather unavailable')
    const data = await response.json() as { current?: { temperature_2m?: number; precipitation?: number; wind_speed_10m?: number; weather_code?: number }; daily?: { precipitation_sum?: number[]; precipitation_probability_max?: number[] } }
    const code = data.current?.weather_code ?? 0
    return { temperature: data.current?.temperature_2m ?? 0, precipitation: data.current?.precipitation ?? 0, wind: data.current?.wind_speed_10m ?? 0, weatherCode: code, weatherSummary: weatherSummary(code), forecastRain: data.daily?.precipitation_sum?.[0] ?? 0, rainProbability: data.daily?.precipitation_probability_max?.[0] ?? 0, fetchedAt: new Date().toISOString(), demo: false }
  } catch {
    return { temperature: 24, precipitation: 2.4, wind: 12, weatherCode: 61, weatherSummary: 'Rain', forecastRain: 8, rainProbability: 65, fetchedAt: new Date().toISOString(), demo: true }
  }
}
