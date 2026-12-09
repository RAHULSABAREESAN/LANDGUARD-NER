import { useEffect, useState } from 'react'
import { divIcon } from 'leaflet'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { MapResizeHandler } from './MapResizeHandler'

const NER_CENTER: [number, number] = [26.2, 92.7]
const NER_BOUNDS: [[number, number], [number, number]] = [
  [21.5, 87.5],
  [29.8, 97.5],
]

const northeastStates = [
  { name: 'Assam', position: [26.2, 92.9] as [number, number] },
  { name: 'Arunachal Pradesh', position: [28.2, 94.7] as [number, number] },
  { name: 'Manipur', position: [24.8, 93.9] as [number, number] },
  { name: 'Meghalaya', position: [25.5, 91.3] as [number, number] },
  { name: 'Mizoram', position: [23.3, 92.8] as [number, number] },
  { name: 'Nagaland', position: [26.2, 94.5] as [number, number] },
  { name: 'Sikkim', position: [27.5, 88.5] as [number, number] },
  { name: 'Tripura', position: [23.9, 91.9] as [number, number] },
]

function MapViewportController() {
  const map = useMap()

  useEffect(() => {
    map.fitBounds(NER_BOUNDS, { padding: [20, 20] })
    const timer = window.setTimeout(() => map.invalidateSize(), 150)

    return () => window.clearTimeout(timer)
  }, [map])

  return null
}

export function NERMap() {
  const [tileError, setTileError] = useState(false)
  const markerIcon = divIcon({
    className: '',
    html: '<span class="flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white bg-emerald-500 shadow-md"></span>',
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  })

  return (
    <div className="relative w-full rounded-2xl border border-slate-200 bg-slate-50 shadow-inner shadow-slate-200/60">
      <div className="h-[320px] w-full sm:h-[420px] lg:h-[600px] xl:h-[680px]">
        <MapContainer
          center={NER_CENTER}
          zoom={6}
          scrollWheelZoom
          className="h-full w-full"
          zoomControl
        >
          <MapViewportController />
          <MapResizeHandler />
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            eventHandlers={{
              tileerror: () => setTileError(true),
            }}
          />

          {northeastStates.map((state) => (
            <Marker key={state.name} position={state.position} icon={markerIcon}>
              <Popup>{state.name}</Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {tileError && (
        <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          Map information is temporarily unavailable. Please check your network connection.
        </div>
      )}
    </div>
  )
}
