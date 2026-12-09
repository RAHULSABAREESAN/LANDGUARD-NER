import { supabase } from '../lib/supabase'
import type { RouteOption } from './routing/routingService'

export type TransportDraft = { name: string; sourceName: string; destinationName: string; source: [number, number]; destination: [number, number]; cargoType: string; cargoDescription: string; priority: string; scheduledStart: string; expectedArrival: string; notes: string; selectedRoute?: RouteOption }
export const demoOwnerOperations = [{ id: 'TRP-DEMO-1028', name: 'Medical supply run', source: 'Guwahati', destination: 'Tawang' }]
export const demoAssignableDrivers = [{ id: 'demo-driver', name: 'Aarav Sharma', lastSeen: 'Seen just now' }, { id: 'demo-driver-2', name: 'Maya Das', lastSeen: 'Seen 4 min ago' }]
export const demoVehicles = [{ id: 'demo-vehicle-1', registration: 'AS-01-OR-2841', type: 'Medical cargo truck' }, { id: 'demo-vehicle-2', registration: 'ML-05-OR-1907', type: 'Lorry' }]
export function getRegisteredAssignableDrivers() {
  try { return (JSON.parse(localStorage.getItem('orion_org_drivers') ?? '[]') as { id: string; name: string; status: string; isAvailable?: boolean }[]).filter((driver) => driver.status === 'APPROVED' && driver.isAvailable !== false).map((driver) => ({ id: driver.id, name: driver.name, lastSeen: 'Active and approved organization driver' })) } catch { return [] }
}
export function getRegisteredAvailableVehicles() {
  try { return (JSON.parse(localStorage.getItem('orion_org_vehicles') ?? '[]') as { registration: string; type: string }[]).map((vehicle) => ({ id: vehicle.registration, registration: vehicle.registration, type: vehicle.type })) } catch { return [] }
}
export function getDemoOwnerOperations() { try { const saved = localStorage.getItem('orion_demo_operation'); if (!saved) return demoOwnerOperations; const operation = JSON.parse(saved) as { id: string; name: string; sourceName: string; destinationName: string }; return [{ id: operation.id, name: operation.name, source: operation.sourceName, destination: operation.destinationName }, ...demoOwnerOperations.filter((item) => item.id !== operation.id)] } catch { return demoOwnerOperations } }
export function getDemoOperationById(operationId: string) { try { const saved = localStorage.getItem('orion_demo_operation'); if (!saved) return null; const operation = JSON.parse(saved) as TransportDraft & { id: string }; return operation.id === operationId ? operation : null } catch { return null } }
export interface RouteConditionProvider { getTrafficConditions(): Promise<'available' | 'unavailable'>; getRoadClosures(): Promise<string[]> }
export class ConfiguredRouteConditionProvider implements RouteConditionProvider { async getTrafficConditions() { return import.meta.env.VITE_TRAFFIC_PROVIDER_URL ? 'available' as const : 'unavailable' as const }; async getRoadClosures() { return [] } }
export const routeConditionProvider = new ConfiguredRouteConditionProvider()

export async function createTransportOperation(draft: TransportDraft, ownerId: string): Promise<{ id: string | null; demo: boolean }> {
  if (!draft.selectedRoute) throw new Error('A drivable road route is required before creating transport.')
  if (!supabase) { const operation = { ...draft, id: `TRP-DEMO-${Date.now()}`, ownerId, createdAt: new Date().toISOString() }; localStorage.setItem('orion_demo_operation', JSON.stringify(operation)); window.dispatchEvent(new Event('orion-operation')); return { id: operation.id, demo: true } }
  const { data, error } = await supabase.from('transport_operations').insert({ owner_id: ownerId, name: draft.name, cargo_type: draft.cargoType, cargo_description: draft.cargoDescription, source_name: draft.sourceName, source_latitude: draft.source[0], source_longitude: draft.source[1], destination_name: draft.destinationName, destination_latitude: draft.destination[0], destination_longitude: draft.destination[1], status: 'CREATED', priority: draft.priority, scheduled_start: draft.scheduledStart || null, expected_arrival: draft.expectedArrival || null, notes: draft.notes, selected_route: draft.selectedRoute }).select('id').single()
  if (error) throw error
  const lineString = `LINESTRING(${draft.selectedRoute.geometry.map(([lat, lng]) => `${lng} ${lat}`).join(',')})`
  const { error: routeError } = await supabase.from('route_options').insert({ operation_id: data.id, route_key: draft.selectedRoute.id, geometry: lineString, distance_km: draft.selectedRoute.distanceMeters / 1000, estimated_minutes: Math.round(draft.selectedRoute.durationSeconds / 60), duration_seconds: Math.round(draft.selectedRoute.durationSeconds), risk: 'UNKNOWN', recommended: true, provider: 'osrm' })
  if (routeError) throw routeError
  return { id: data.id, demo: false }
}

export async function assignTransport(input: { ownerId: string; operationId: string; driverId: string; vehicleId: string }): Promise<{ demo: boolean }> {
  if (!supabase) {
    if (!getRegisteredAssignableDrivers().some((driver) => driver.id === input.driverId)) throw new Error('This driver is currently inactive or unavailable for assignment.')
    localStorage.setItem('orion_demo_assignment', JSON.stringify({ ...input, status: 'ASSIGNED', assignedAt: new Date().toISOString() })); window.dispatchEvent(new Event('orion-assignment')); return { demo: true }
  }
  const { error } = await supabase.rpc('assign_transport_operation', { target_operation_id: input.operationId, target_driver_id: input.driverId, target_vehicle_id: input.vehicleId })
  if (error) throw error
  return { demo: false }
}
