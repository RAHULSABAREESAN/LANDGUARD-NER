export interface RoutePoint { lat: number; lng: number }
export interface RouteInstruction { instruction: string; distanceMeters: number; durationSeconds: number; location: RoutePoint }
export interface RouteOption { id: string; geometry: [number, number][]; distanceMeters: number; durationSeconds: number; instructions: RouteInstruction[] }
export interface RoutingProvider { getRoutes(source: RoutePoint, destination: RoutePoint): Promise<RouteOption[]> }
