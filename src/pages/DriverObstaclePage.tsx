import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowLeft, CheckCircle2, MapPin, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/useAuth'
import { submitObstacleWithAlerts } from '../services/emergencyService'
import { assignmentForDriver } from '../services/demoFleetService'

const types = ['Accident', 'Road Damage', 'Landslide', 'Flood', 'Tree Fall', 'Bridge Damage', 'Road Block', 'Natural Disaster', 'Security Threat', 'Fire', 'Heavy Traffic', 'Other']
const responses = ['General Assistance', 'Police Assistance', 'Fire Assistance', 'Road Clearance', 'Medical Assistance', 'Disaster Response', 'Security Response']

export default function DriverObstaclePage() {
  const { user } = useAuth()
  const [position, setPosition] = useState<GeolocationPosition | null>(null)
  const [files, setFiles] = useState<File[]>([])
  const [emergency, setEmergency] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!navigator.geolocation) { setError('Browser location is unavailable.'); return }
    navigator.geolocation.getCurrentPosition(
      (position) => setPosition(position),
      () => setError('Location permission is required to geotag this report.'),
    )
  }, [])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setMessage('')
    if (emergency && !window.confirm('Send this obstacle as an emergency alert?')) return
    if (!user) { setError('Your session has expired. Please sign in again.'); return }
    const assignment = assignmentForDriver(user.id)
    if (!assignment) { setError('You can report an obstacle only after your owner assigns you a transport job.'); return }
    if (!position) { setError('GPS coordinates are required before submission.'); return }
    const form = new FormData(event.currentTarget)
    try {
      const result = await submitObstacleWithAlerts({ driverId: user.id, operationId: assignment.operationId, type: String(form.get('type')), severity: emergency ? 'critical' : String(form.get('severity')), description: String(form.get('description')), requiredResponse: String(form.get('requiredResponse')), latitude: position.coords.latitude, longitude: position.coords.longitude, gpsAccuracy: position.coords.accuracy, emergencyEscalation: emergency, files })
      setMessage(`${result.demo ? 'SIMULATED DISPATCH' : 'Obstacle recorded'} · ${result.id}. Owner and government alert records were created.`)
      event.currentTarget.reset(); setFiles([]); setEmergency(false)
    } catch (submitError) { setError(submitError instanceof Error ? submitError.message : 'The obstacle could not be submitted.') }
  }

  return <main className="min-h-screen bg-slate-100 px-4 py-6 sm:px-7"><div className="mx-auto max-w-3xl"><Link to="/driver/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950"><ArrowLeft size={16} /> Driver dashboard</Link><div className="mt-7"><p className="text-xs font-bold uppercase tracking-[0.22em] text-red-700">DRIVER SAFETY</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight">Report obstacle</h1><p className="mt-2 text-sm text-slate-600">Capture the route hazard, attach evidence, and alert the right response teams.</p></div>{message && <div role="status" className="mt-5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><CheckCircle2 size={17} />{message}</div>}{error && <div role="alert" className="mt-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"><AlertTriangle size={17} />{error}</div>}
    <form onSubmit={submit} className="mt-7 grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="grid gap-5 sm:grid-cols-2"><Field label="Obstacle type"><select name="type" required className="control"><option value="">Select type</option>{types.map((type) => <option key={type}>{type}</option>)}</select></Field><Field label="Severity"><select name="severity" required className="control"><option>low</option><option>medium</option><option>high</option><option>critical</option></select></Field></div><div className="grid gap-5 sm:grid-cols-2"><Field label="Required response"><select name="requiredResponse" className="control">{responses.map((response) => <option key={response}>{response}</option>)}</select></Field><label className="flex min-h-11 items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-bold text-red-800"><input type="checkbox" checked={emergency} onChange={(event) => setEmergency(event.target.checked)} className="h-5 w-5" /> Emergency escalation</label></div><Field label="Description"><textarea name="description" required rows={5} placeholder="What happened? Is the road passable?" className="control py-3" /></Field><div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4"><label className="flex cursor-pointer items-center gap-3 text-sm font-bold"><Upload size={18} className="text-emerald-700" /> Take or add photo/video<input type="file" multiple accept="image/*,video/*" capture="environment" className="sr-only" onChange={(event) => setFiles(Array.from(event.target.files ?? []))} /></label><p className="mt-2 text-xs text-slate-500">{files.length ? `${files.length} file(s) selected` : 'Camera uploads include the current GPS capture. Each file must be under 25 MB.'}</p></div><div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-4 text-sm"><MapPin size={18} className="text-emerald-700" />{position ? <span>GPS captured: {position.coords.latitude.toFixed(5)}, {position.coords.longitude.toFixed(5)} · accuracy ±{Math.round(position.coords.accuracy)}m</span> : <span className="text-slate-600">Waiting for GPS permission...</span>}</div><button className="min-h-12 w-full rounded-lg bg-red-600 px-4 py-3 text-sm font-bold tracking-wide text-white hover:bg-red-700">{emergency ? 'SEND EMERGENCY ALERT' : 'SUBMIT OBSTACLE REPORT'}</button></form></div></main>
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="text-sm font-semibold">{label}<span className="mt-2 block">{children}</span></label> }
