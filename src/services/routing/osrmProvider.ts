import type { RouteInstruction, RouteOption, RoutePoint, RoutingProvider } from './routingTypes'

type OsrmStep = { distance: number; duration: number; name?: string; maneuver?: { type?: string; modifier?: string; location: [number, number] } }
type OsrmRoute = { distance: number; duration: number; geometry?: { coordinates: [number, number][] }; legs?: { steps?: OsrmStep[] }[] }
const cache = new Map<string, { expiresAt: number; routes: RouteOption[] }>()

export class OsrmRoutingProvider implements RoutingProvider {
  private readonly baseUrl = (import.meta.env.VITE_ROUTING_API_URL ?? 'https://router.project-osrm.org').replace(/\/$/, '')

  async getRoutes(source: RoutePoint, destination: RoutePoint): Promise<RouteOption[]> {
    const key = `${source.lat.toFixed(5)},${source.lng.toFixed(5)}:${destination.lat.toFixed(5)},${destination.lng.toFixed(5)}`
    const cached = cache.get(key)
    if (cached && cached.expiresAt > Date.now()) return cached.routes
    // OSRM URLs use longitude,latitude. GeoJSON responses are converted below for Leaflet.
    const path = `${source.lng},${source.lat};${destination.lng},${destination.lat}`
    const response = await fetch(`${this.baseUrl}/route/v1/driving/${path}?overview=full&geometries=geojson&steps=true&alternatives=true`)
    if (!response.ok) throw new Error('Unable to calculate a drivable route. Please check the routing service or try again.')
    const payload = await response.json() as { code?: string; routes?: OsrmRoute[]; message?: string }
    if (payload.code !== 'Ok' || !payload.routes?.length) throw new Error('No drivable route is available for these locations.')
    const routes = payload.routes.map((route, index) => this.toRouteOption(route, index))
    cache.set(key, { routes, expiresAt: Date.now() + 10 * 60 * 1000 })
    return routes
  }

  private toRouteOption(route: OsrmRoute, index: number): RouteOption {
    const coordinates = route.geometry?.coordinates ?? []
    if (coordinates.length < 2) throw new Error('Routing service returned no road geometry.')
    return { id: `osrm-${index + 1}`, geometry: coordinates.map(([lng, lat]) => [lat, lng]), distanceMeters: route.distance, durationSeconds: route.duration, instructions: (route.legs ?? []).flatMap((leg) => (leg.steps ?? []).map((step) => this.toInstruction(step))) }
  }

  private toInstruction(step: OsrmStep): RouteInstruction {
    const maneuver = step.maneuver
    const road = step.name ? ` on ${step.name}` : ''
    const action = [maneuver?.modifier, maneuver?.type].filter(Boolean).join(' ') || 'Continue'
    return { instruction: `${action[0].toUpperCase()}${action.slice(1)}${road}`, distanceMeters: step.distance, durationSeconds: step.duration, location: { lat: maneuver?.location[1] ?? 0, lng: maneuver?.location[0] ?? 0 } }
  }
}
