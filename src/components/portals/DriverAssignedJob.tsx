import { useEffect, useState } from 'react'
import { Route, ShieldAlert, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/useAuth'
import { useRoute } from '../../hooks/useRoute'
import { assignmentForDriver } from '../../services/demoFleetService'
import { getDemoOperationById } from '../../services/transportService'

export function DriverAssignedJob() {
  const { user } = useAuth()
  const [version, setVersion] = useState(0)
  useEffect(() => { const refresh = () => setVersion((value) => value + 1); window.addEventListener('orion-assignment', refresh); return () => window.removeEventListener('orion-assignment', refresh) }, [])
  const assignment = user ? assignmentForDriver(user.id) : null
  const assigned = assignment ? getDemoOperationById(assignment.operationId) : null
  const { routes, loading, error } = useRoute(assigned?.source ?? null, assigned?.destination ?? null)
  if (!assigned || !assignment) return <section key={version} className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-slate-500">MY ASSIGNED JOB</p><h2 className="mt-2 text-lg font-bold">No route assigned yet</h2><p className="mt-2 text-sm text-slate-600">Your approved owner will assign a route, truck, and driver before it appears here.</p></section>
  return <section key={version} className="mt-6 rounded-2xl border border-sky-200 bg-white p-5 shadow-sm"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-sky-700">MY ASSIGNED JOB</p><div className="mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><h2 className="text-xl font-bold">{assigned.name}</h2><p className="mt-1 text-sm text-slate-600">{assigned.sourceName} → {assigned.destinationName}</p><p className="mt-2 inline-flex items-center gap-2 text-xs font-semibold text-slate-700"><Truck size={14} /> Assigned truck: {assignment.vehicleId}</p></div><Link to="/driver/navigation" className="rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-bold text-white">OPEN ASSIGNED ROUTE</Link></div>{loading && <p className="mt-4 text-sm text-slate-600">Calculating feasible road routes...</p>}{error && <p className="mt-4 text-sm text-red-700">{error}</p>}{routes.length > 0 && <div className="mt-5 grid gap-3 sm:grid-cols-2">{routes.slice(0, 2).map((route, index) => <div key={route.id} className={`rounded-xl border p-4 ${index === 0 ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200'}`}><div className="flex items-center gap-2"><Route size={16} className="text-emerald-700" /><strong className="text-sm">Route {index + 1}{index === 0 ? ' · Recommended' : ''}</strong></div><p className="mt-2 text-sm text-slate-700">{(route.distanceMeters / 1000).toFixed(1)} km · {Math.round(route.durationSeconds / 60)} min</p></div>)}</div>}<Link to="/driver/report-obstacle" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-red-700"><ShieldAlert size={16} /> REPORT A DISASTER OR OBSTACLE ON THIS ROUTE</Link></section>
}
