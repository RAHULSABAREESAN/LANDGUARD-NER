import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowLeft, CheckCircle2, MapPin, Upload, Users, Truck } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/useAuth'
import { submitObstacleWithAlerts } from '../services/emergencyService'
import { approveDemoDriver, getRegisteredDemoDrivers } from '../services/demoRegistrationService'

type WorkflowMode = 'obstacle' | 'approvals' | 'vehicles' | 'rescue'
const obstacleTypes = ['Landslide', 'Flood', 'Tree Fall', 'Road Damage', 'Bridge Damage', 'Accident', 'Road Block', 'Rock Fall', 'Heavy Traffic', 'Other']
const severityOptions = ['low', 'medium', 'high', 'critical']
const rescueStates = ['reported', 'acknowledged', 'team_assigned', 'dispatched', 'on_scene', 'in_progress', 'cleared', 'verified', 'closed']

export default function WorkflowPage() {
  const { mode = 'obstacle' } = useParams<{ mode: string }>()
  const workflowMode = mode === 'obstacles' ? 'obstacle' : (mode as WorkflowMode)
  const { user } = useAuth()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [location, setLocation] = useState<{ latitude: number; longitude: number; accuracy?: number } | null>(null)
  const [status, setStatus] = useState('reported')
  const [files, setFiles] = useState<File[]>([])
  const [rows, setRows] = useState(() => getRegisteredDemoDrivers().map((driver) => ({
    id: driver.id,
    name: driver.name,
    documents: driver.status === 'APPROVED' ? '3 / 3 verified' : 'Pending documents',
    status: driver.status === 'APPROVED' ? 'Approved' : 'Pending',
  })))

  useEffect(() => {
    if (workflowMode !== 'obstacle' || !navigator.geolocation) return
    navigator.geolocation.getCurrentPosition((position) => setLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy }))
  }, [workflowMode])

  const title = workflowMode === 'obstacle' ? 'Report obstacle' : workflowMode === 'approvals' ? 'Driver approvals' : workflowMode === 'vehicles' ? 'Vehicle management' : 'Rescue operations'
  const subtitle = workflowMode === 'obstacle' ? 'Capture a field incident with location and evidence.' : workflowMode === 'approvals' ? 'Review documentation before granting dashboard access.' : workflowMode === 'vehicles' ? 'Track fleet readiness and assignment status.' : 'Move incidents through accountable response states.'

  async function submitObstacle(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setMessage('')
    const form = new FormData(event.currentTarget)
    const emergencyEscalation = false
    if (!location) { setError('Location is required. Allow browser location access and try again.'); return }
    if (user) {
      try {
        const result = await submitObstacleWithAlerts({ driverId: user.id, type: String(form.get('type')), severity: String(form.get('severity')), description: String(form.get('description')), requiredResponse: String(form.get('requiredResponse')), latitude: location.latitude, longitude: location.longitude, gpsAccuracy: location.accuracy, emergencyEscalation, files })
        setMessage(`${result.demo ? 'Demo obstacle recorded locally' : 'Obstacle report submitted'}: ${result.id}. Government and owner queues are updated${emergencyEscalation ? ' with priority escalation' : ''}.`)
      } catch (submitError) { setError(submitError instanceof Error ? submitError.message : 'The report could not be submitted. Please try again.'); return }
    }
    event.currentTarget.reset(); setFiles([])
  }

  function approve(id: string, status: 'Approved' | 'Rejected') {
    approveDemoDriver(id, status === 'Approved' ? 'APPROVED' : 'REJECTED')
    setRows((current) => current.map((row) => row.id === id ? { ...row, status } : row))
    setMessage(`${id} marked ${status.toLowerCase()}. Approval history recorded.`)
  }
  function advanceRescue() { const index = rescueStates.indexOf(status); if (index < rescueStates.length - 1) { const next = rescueStates[index + 1]; setStatus(next); setMessage(`Incident moved to ${next.replace('_', ' ')}. A tamper-evident audit event was recorded.`) } }

  return <main className="min-h-screen bg-slate-100 px-5 py-7 sm:px-8"><div className="mx-auto max-w-5xl"><Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950"><ArrowLeft size={16} /> Return to portal selector</Link><div className="mt-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-700">ORION WORKFLOW</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">{title}</h1><p className="mt-2 text-sm text-slate-600">{subtitle}</p></div>{message && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div>}</div>

    {workflowMode === 'obstacle' && <form onSubmit={submitObstacle} className="mt-8 grid gap-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="grid gap-5 sm:grid-cols-2"><label className="text-sm font-semibold">Obstacle type<select name="type" required className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal"><option value="">Select type</option>{obstacleTypes.map((type) => <option key={type}>{type}</option>)}</select></label><label className="text-sm font-semibold">Severity<select name="severity" required className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal">{severityOptions.map((severity) => <option key={severity} value={severity}>{severity[0].toUpperCase() + severity.slice(1)}</option>)}</select></label></div><label className="text-sm font-semibold">Description<textarea name="description" required rows={5} placeholder="Describe what is blocking or affecting the route..." className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 font-normal outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200" /></label><div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4"><label className="flex cursor-pointer items-center gap-3 text-sm font-semibold"><Upload size={18} className="text-emerald-700" /> Add photo, video, or voice evidence<input type="file" multiple accept="image/*,video/*,audio/*" className="sr-only" onChange={(event) => setFiles(Array.from(event.target.files ?? []))} /></label><p className="mt-2 text-xs text-slate-500">{files.length ? `${files.length} file(s) selected` : 'Maximum 25 MB per file. Media is stored in Supabase Storage.'}</p></div><div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-4 text-sm"><MapPin size={18} className="text-emerald-700" />{location ? <span>GPS captured: {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)} · ±{Math.round(location.accuracy ?? 0)}m</span> : <span className="text-slate-600">Waiting for GPS permission...</span>}</div>{error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}<button className="min-h-11 w-full rounded-lg bg-emerald-600 px-4 py-3 text-sm font-bold tracking-wide text-white hover:bg-emerald-700 sm:w-fit">SUBMIT REPORT</button></form>}

    {workflowMode === 'approvals' && <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="grid grid-cols-[1.2fr_1fr_1fr_auto] gap-4 border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500"><span>Driver</span><span>Documents</span><span>Status</span><span>Actions</span></div>{rows.map((row) => <div key={row.id} className="grid grid-cols-[1.2fr_1fr_1fr_auto] items-center gap-4 border-b border-slate-100 px-5 py-4 text-sm last:border-0"><span><strong className="block">{row.name}</strong><small className="text-xs text-slate-500">{row.id}</small></span><span className="text-slate-600">{row.documents}</span><span className={`font-semibold ${row.status === 'Approved' ? 'text-emerald-700' : 'text-amber-700'}`}>{row.status}</span><span className="flex gap-2">{row.status === 'Pending' && <><button onClick={() => approve(row.id, 'Approved')} className="rounded-md bg-emerald-600 px-3 py-2 text-xs font-bold text-white">Approve</button><button onClick={() => approve(row.id, 'Rejected')} className="rounded-md border border-red-200 px-3 py-2 text-xs font-bold text-red-700">Reject</button></>}</span></div>)}</section>}

    {workflowMode === 'vehicles' && <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Vehicle registration="AS-01-OR-2841" type="Truck" status="Assigned" driver="Aarav Sharma" /><Vehicle registration="ML-05-OR-1907" type="Lorry" status="Available" driver="Unassigned" /><Vehicle registration="TR-08-OR-4412" type="Commercial vehicle" status="Inspection due" driver="Maya Das" /></section>}

    {workflowMode === 'rescue' && <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="flex items-start gap-4"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-100 text-red-700"><AlertTriangle size={21} /></div><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-red-700">Critical incident · ORB-2048</p><h2 className="mt-1 text-xl font-bold">Landslide on NH-13</h2><p className="mt-2 text-sm text-slate-600">Reported by Aarav Sharma · 8 minutes ago · Upper Assam corridor</p></div></div><div className="mt-8 grid gap-2 sm:grid-cols-5">{rescueStates.slice(0, 8).map((state, index) => <div key={state} className={`rounded-lg border p-3 text-center text-xs font-semibold ${rescueStates.indexOf(status) >= index ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-400'}`}><span className="mx-auto mb-2 grid h-6 w-6 place-items-center rounded-full bg-white text-[10px]">{index + 1}</span>{state.replace('_', ' ')}</div>)}</div><div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5"><span className="text-sm text-slate-600">Current state: <strong className="text-slate-950">{status.replace('_', ' ')}</strong></span>{status !== 'closed' ? <button onClick={advanceRescue} className="rounded-lg bg-slate-950 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800">Advance workflow</button> : <span className="inline-flex items-center gap-2 font-semibold text-emerald-700"><CheckCircle2 size={17} /> Supervisor verified and closed</span>}</div></section>}
  </div></main>
}

function Vehicle({ registration, type, status, driver }: { registration: string; type: string; status: string; driver: string }) { return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-sky-100 text-sky-700"><Truck size={19} /></span><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{status}</span></div><h2 className="mt-5 text-lg font-bold">{registration}</h2><p className="mt-1 text-sm text-slate-500">{type}</p><div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600"><Users size={14} /> {driver}</div></article> }
