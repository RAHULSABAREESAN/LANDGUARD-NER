import { useCallback, useEffect, useState } from 'react'
import { getDrivingRoutes, type RouteOption } from '../services/routing/routingService'

export function useRoute(source: [number, number] | null, destination: [number, number] | null) {
  const [routes, setRoutes] = useState<RouteOption[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const calculate = useCallback(async () => {
    if (!source || !destination) { setRoutes([]); return }
    setLoading(true); setError('')
    try { setRoutes(await getDrivingRoutes({ lat: source[0], lng: source[1] }, { lat: destination[0], lng: destination[1] })) }
    catch (cause) { setRoutes([]); setError(cause instanceof Error ? cause.message : 'Unable to calculate a drivable route.') }
    finally { setLoading(false) }
  }, [source, destination])
  useEffect(() => {
    let cancelled = false
    void Promise.resolve().then(() => calculate()).then(() => {
      if (cancelled) return
    })
    return () => { cancelled = true }
  }, [calculate])
  return { routes, loading, error, recalculate: calculate }
}
