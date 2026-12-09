import { useEffect, useState } from 'react'

function snapshot() {
  try {
    const drivers = JSON.parse(localStorage.getItem('orion_org_drivers') ?? '[]') as { status: string }[]
    const vehicles = JSON.parse(localStorage.getItem('orion_org_vehicles') ?? '[]') as unknown[]
    const operation = localStorage.getItem('orion_demo_operation') ? 1 : 0
    const assignment = localStorage.getItem('orion_demo_assignment') ? 1 : 0
    return { drivers: drivers.filter((driver) => driver.status === 'APPROVED').length, vehicles: vehicles.length, operation, assignment }
  } catch { return { drivers: 0, vehicles: 0, operation: 0, assignment: 0 } }
}
export function OwnerWorkflowCounts() {
  const [counts, setCounts] = useState(snapshot)
  useEffect(() => { const refresh = () => setCounts(snapshot()); window.addEventListener('orion-operation', refresh); window.addEventListener('orion-assignment', refresh); return () => { window.removeEventListener('orion-operation', refresh); window.removeEventListener('orion-assignment', refresh) } }, [])
  return <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Card label="Approved drivers" value={counts.drivers} empty="No approved drivers" /><Card label="Registered vehicles" value={counts.vehicles} empty="No vehicles added" /><Card label="Created routes" value={counts.operation} empty="No route created" /><Card label="Assigned operations" value={counts.assignment} empty="No driver assigned" /></section>
}
function Card({ label, value, empty }: { label: string; value: number; empty: string }) { return <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-medium text-slate-500">{label}</p>{value ? <strong className="mt-2 block text-2xl text-slate-950">{value}</strong> : <p className="mt-3 text-sm font-semibold text-slate-500">{empty}</p>}</article> }
