const northeastLocations: Record<string, [number, number]> = {
  guwahati: [26.1445, 91.7362], tawang: [27.5861, 91.8594], shillong: [25.5788, 91.8933], itanagar: [27.0844, 93.6053], imphal: [24.8170, 93.9368], agartala: [23.8315, 91.2868], aizawl: [23.7271, 92.7176], kohima: [25.6751, 94.1086], gangtok: [27.3389, 88.6065], silchar: [24.8333, 92.7789], dibrugarh: [27.4728, 94.9120], tezpur: [26.6338, 92.7926], hawai: [27.8894, 96.8026],
  assam: [26.1445, 91.7362], arunachal: [27.0844, 93.6053], 'arunachal pradesh': [27.0844, 93.6053], meghalaya: [25.5788, 91.8933], manipur: [24.8170, 93.9368], mizoram: [23.7271, 92.7176], nagaland: [25.6751, 94.1086], tripura: [23.8315, 91.2868], sikkim: [27.3389, 88.6065],
}

export async function findLocation(query: string): Promise<[number, number]> {
  const directMatch = query.trim().toLowerCase()
  if (northeastLocations[directMatch]) return northeastLocations[directMatch]
  const normalized = directMatch.replace(/,\s*(assam|arunachal pradesh|meghalaya|manipur|mizoram|nagaland|tripura|sikkim|india)$/i, '').trim()
  if (northeastLocations[normalized]) return northeastLocations[normalized]
  const geocoder = import.meta.env.VITE_GEOCODING_API_URL ?? 'https://nominatim.openstreetmap.org'
  try {
    const response = await fetch(`${geocoder.replace(/\/$/, '')}/search?format=jsonv2&limit=1&addressdetails=1&countrycodes=in&q=${encodeURIComponent(`${query}, India`)}`)
    if (response.ok) {
      const matches = await response.json() as { lat: string; lon: string }[]
      if (matches[0]) return [Number(matches[0].lat), Number(matches[0].lon)]
    }
  } catch { /* Try the independent city geocoder below. */ }
  const fallback = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=${encodeURIComponent(query)}`)
  if (!fallback.ok) throw new Error('Location search is unavailable. Select the source and destination directly on the map.')
  const data = await fallback.json() as { results?: { latitude: number; longitude: number; country_code?: string }[] }
  const match = data.results?.find((item) => item.country_code === 'IN') ?? data.results?.[0]
  if (!match) throw new Error(`Location not found: ${query}. Select the point directly on the map.`)
  return [match.latitude, match.longitude]
}
