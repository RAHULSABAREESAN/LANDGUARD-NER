import { useEffect } from 'react'
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useRoute } from '../../hooks/useRoute'
import { MapResizeHandler } from './MapResizeHandler'

const fallbackSource: [number, number] = [26.1445, 91.7362]
const fallbackDestination: [number, number] = [27.5861, 91.8594]
const marker = L.divIcon({ className: '', html: '<span class="block h-4 w-4 rounded-full border-2 border-white bg-emerald-600 shadow"></span>', iconSize: [16, 16], iconAnchor: [8, 8] })
function FitRoadRoute({ geometry }: { geometry: [number, number][] }) { const map = useMap(); useEffect(() => { if (geometry.length > 1) map.fitBounds(geometry, { padding: [28, 28] }) }, [map, geometry]); return null }

export function DriverRoutePreview() {
  const operation = readOperation()
  const source = operation?.source ?? fallbackSource; const destination = operation?.destination ?? fallbackDestination
  const { routes, loading, error } = useRoute(source, destination)
  const route = routes[0]
  return <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-3"><div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-emerald-700">PERMANENT ROUTE MAP</p><h2 className="mt-1 text-lg font-bold">{operation?.sourceName ?? 'Guwahati'} → {operation?.destinationName ?? 'Tawang'}</h2></div>{route && <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">{(route.distanceMeters / 1000).toFixed(1)} km · {Math.round(route.durationSeconds / 60)} min</span>}</div><div className="h-[320px] sm:h-[420px]"><MapContainer center={source} zoom={7} scrollWheelZoom className="h-full w-full"><MapResizeHandler />{route && <FitRoadRoute geometry={route.geometry} />}<TileLayer attribution="© OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" /><Marker position={source} icon={marker}><Popup>Source</Popup></Marker><Marker position={destination} icon={marker}><Popup>Destination</Popup></Marker>{route && <Polyline positions={route.geometry} pathOptions={{ color: '#059669', weight: 6 }} />}</MapContainer></div>{loading && <p className="p-3 text-sm text-slate-600">Calculating exact road route...</p>}{error && <p role="alert" className="p-3 text-sm text-red-700">{error}</p>}</section>
}
function readOperation(): { sourceName: string; destinationName: string; source: [number, number]; destination: [number, number] } | null { try { const value = localStorage.getItem('orion_demo_operation'); return value ? JSON.parse(value) : null } catch { return null } }
