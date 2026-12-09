import { OsrmRoutingProvider } from './osrmProvider'
import type { RouteOption, RoutePoint } from './routingTypes'
export type { RouteInstruction, RouteOption, RoutePoint, RoutingProvider } from './routingTypes'
const provider = new OsrmRoutingProvider()
export function getDrivingRoutes(source: RoutePoint, destination: RoutePoint): Promise<RouteOption[]> { return provider.getRoutes(source, destination) }
export async function getDrivingRoute(source: RoutePoint, destination: RoutePoint): Promise<RouteOption> { return (await provider.getRoutes(source, destination))[0] }
