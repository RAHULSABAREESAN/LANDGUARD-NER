import { useEffect, useState } from 'react'
import { MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'

const NER_CENTER: [number, number] = [26.2, 92.7]
const NER_BOUNDS: [[number, number], [number, number]] = [[21.5, 87.5], [29.8, 97.5]]
const sourceIcon = L.divIcon({ className: '', html: '<span class="block h-4 w-4 rounded-full border-2 border-white bg-emerald-600 shadow"></span>', iconSize: [16, 16], iconAnchor: [8, 8] })
const destinationIcon = L.divIcon({ className: '', html: '<span class="block h-4 w-4 rounded-full border-2 border-white bg-rose-600 shadow"></span>', iconSize: [16, 16], iconAnchor: [8, 8] })
function ClickHandler({ onPick }: { onPick: (point: [number, number]) => void }) { useMapEvents({ click: (event) => onPick([event.latlng.lat, event.latlng.lng]) }); return null }
function FitRoadRoute({ route }: { route: [number, number][] }) { const map = useMap(); useEffect(() => { if (route.length > 1) map.fitBounds(route, { padding: [32, 32] }) }, [map, route]); return null }

export function TransportMapPicker({ source, destination, route, onSourceChange, onDestinationChange }: { source: [number, number] | null; destination: [number, number] | null; route: [number, number][]; onSourceChange: (point: [number, number]) => void; onDestinationChange: (point: [number, number]) => void }) {
  const [nextPoint, setNextPoint] = useState<'source' | 'destination'>('source')
  function pick(point: [number, number]) { if (nextPoint === 'source') { onSourceChange(point); setNextPoint('destination') } else { onDestinationChange(point); setNextPoint('source') } }
  return <div className="overflow-hidden rounded-xl border border-slate-200"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs"><span className="font-semibold text-slate-700">North East India · click map to set {nextPoint}</span><span className="text-slate-500">Road route appears after both points are set</span></div><div className="h-[320px] sm:h-[400px]"><MapContainer center={NER_CENTER} zoom={6} minZoom={5} maxBounds={NER_BOUNDS} maxBoundsViscosity={1} scrollWheelZoom className="h-full w-full"><ClickHandler onPick={pick} />{route.length > 1 && <FitRoadRoute route={route} />}<TileLayer attribution="© OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />{source && <Marker position={source} icon={sourceIcon} />}{destination && <Marker position={destination} icon={destinationIcon} />}{route.length > 1 && <Polyline positions={route} pathOptions={{ color: '#059669', weight: 5 }} />}</MapContainer></div></div>
}
