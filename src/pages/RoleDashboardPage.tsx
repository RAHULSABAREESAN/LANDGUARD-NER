import { useState } from 'react'
import { Activity, AlertTriangle, Bell, Building2, ClipboardCheck, Download, FileWarning, Gauge, LayoutDashboard, LogOut, Menu, Package, Radio, Route, ShieldCheck, Truck, Users, X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/useAuth'
import { NERMap } from '../components/maps/NERMap'
import { PortalExperience } from '../components/portals/PortalExperience'
import { downloadAdminWorkbook } from '../services/adminExportService'
import type { UserRole } from '../types/auth'

const nav: Record<UserRole, { label: string; href: string; icon: typeof LayoutDashboard }[]> = {
  driver: [
    { label: 'Dashboard', href: '/driver/dashboard', icon: LayoutDashboard }, { label: 'My Trip', href: '/driver/trip', icon: Route }, { label: 'Navigation', href: '/driver/navigation', icon: Radio }, { label: 'Report Obstacle', href: '/driver/report-obstacle', icon: AlertTriangle }, { label: 'My Reports', href: '/driver/reports', icon: FileWarning },
  ],
  owner: [
    { label: 'Overview', href: '/owner/dashboard', icon: LayoutDashboard }, { label: 'Create Transport', href: '/owner/create-transport', icon: Package }, { label: 'Driver Approvals', href: '/owner/driver-approvals', icon: ClipboardCheck }, { label: 'Drivers', href: '/owner/drivers', icon: Users }, { label: 'Vehicles', href: '/owner/vehicles', icon: Truck }, { label: 'Assignments', href: '/owner/assignments', icon: Route }, { label: 'Obstacle Reports', href: '/owner/obstacles', icon: AlertTriangle },
  ],
  government: [
    { label: 'Command Center', href: '/government/dashboard', icon: LayoutDashboard }, { label: 'Owners', href: '/government/owners', icon: Users }, { label: 'NER Live Map', href: '/government/map', icon: Radio }, { label: 'Obstacle Monitoring', href: '/government/obstacles', icon: AlertTriangle }, { label: 'Rescue Operations', href: '/government/rescue', icon: ShieldCheck }, { label: 'Audit Logs', href: '/government/audit', icon: ClipboardCheck },
  ],
}

const labels: Record<UserRole, { eyebrow: string; title: string; subtitle: string }> = {
  driver: { eyebrow: 'FIELD OPERATIONS', title: 'Driver dashboard', subtitle: 'Your assigned trip and live safety picture' },
  owner: { eyebrow: 'FLEET OPERATIONS', title: 'Operations overview', subtitle: 'Drivers, vehicles, shipments, and incidents in one view' },
  government: { eyebrow: 'REGIONAL COMMAND', title: 'NER command center', subtitle: 'Regional transport safety and emergency response' },
}

function Stat({ label, value, detail, icon: Icon, tone }: { label: string; value: string; detail: string; icon: typeof Activity; tone: string }) {
  const suppressCount = ['Total drivers', 'Fleet vehicles', 'Active shipments', 'Open obstacles'].includes(label)
  return <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className={`mb-5 grid h-9 w-9 place-items-center rounded-lg ${tone}`}><Icon size={17} /></div><p className="text-xs font-medium text-slate-500">{label}</p>{suppressCount ? <strong className="mt-2 block text-sm font-bold text-slate-800">Operational status</strong> : <strong className="mt-1 block text-2xl font-bold text-slate-950">{value}</strong>}<p className="mt-1 text-xs text-slate-500">{suppressCount ? 'Manage records from your organization workspace' : detail}</p></article>
}

export default function RoleDashboardPage({ role }: { role: UserRole }) {
  const { user, signOut } = useAuth()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportMessage, setExportMessage] = useState('')
  const copy = labels[role]
  const items = nav[role]

  async function logout() { await signOut(); window.location.assign('/') }
  async function exportData() {
    setExporting(true); setExportMessage('')
    try { const result = await downloadAdminWorkbook(); setExportMessage(`Downloaded ${result.operations} transport operations and ${result.obstacles} obstacle reports.`) }
    catch { setExportMessage('Unable to export data. Confirm the database is configured and this account has government-admin access.') }
    finally { setExporting(false) }
  }

  return <div className="min-h-screen bg-slate-100 text-slate-900">
    <aside className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-slate-950 p-5 text-white transition-transform lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex items-center justify-between border-b border-slate-800 pb-5"><Link to="/" className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-400/15 text-emerald-300"><ShieldCheck size={19} /></span><span><strong className="block tracking-[0.2em]">ORION</strong><small className="text-[9px] uppercase tracking-[0.18em] text-slate-500">NER intelligence</small></span></Link><button className="lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X size={19} /></button></div>
      <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-3"><p className="text-[10px] uppercase tracking-[0.16em] text-emerald-300">Active portal</p><p className="mt-1 text-sm font-semibold">{copy.eyebrow}</p><p className="mt-1 truncate text-xs text-slate-500">{user?.email ?? 'Demo operator'}</p></div>
      <nav className="mt-6 grid gap-1">{items.map(({ label, href, icon: Icon }) => <Link key={href} to={href} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${location.pathname === href ? 'bg-emerald-400/15 font-semibold text-emerald-200' : 'text-slate-400 hover:bg-slate-900 hover:text-white'}`}><Icon size={17} />{label}</Link>)}</nav>
      <button onClick={logout} className="mt-auto flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-400 hover:bg-slate-900 hover:text-white"><LogOut size={17} />Logout</button>
    </aside>

    <main className="min-h-screen lg:pl-64"><header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur sm:px-8"><button className="rounded-lg p-2 text-slate-600 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20} /></button><div className="hidden text-sm text-slate-500 sm:block">ORION <span className="px-2 text-slate-300">/</span> {copy.eyebrow}</div><div className="flex items-center gap-4"><span className="hidden items-center gap-2 text-xs text-slate-500 sm:flex"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Realtime connected</span><button className="relative rounded-lg p-2 text-slate-600" aria-label="Notifications"><Bell size={18} /><span className="absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] text-white">3</span></button><span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">{user?.full_name?.slice(0, 2).toUpperCase() ?? 'OR'}</span></div></header>
      <div className="mx-auto max-w-7xl px-5 py-7 sm:px-8"><div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-700">{copy.eyebrow}</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">{copy.title}</h1><p className="mt-2 text-sm text-slate-600">{copy.subtitle}</p></div><div className="flex flex-wrap items-center gap-3">{role === 'government' && <button type="button" onClick={exportData} disabled={exporting} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-slate-950 px-4 text-xs font-bold text-white disabled:opacity-60"><Download size={15} />{exporting ? 'PREPARING EXCEL…' : 'DOWNLOAD EXCEL DATA'}</button>}<span className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"><Activity size={14} /> Live system</span></div></div>{role === 'government' && exportMessage && <p role="status" className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{exportMessage}</p>}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{role === 'driver' ? <><Stat label="Current shipment" value="SHP-1087" detail="Medical supplies" icon={Package} tone="bg-emerald-100 text-emerald-700" /><Stat label="Trip status" value="On route" detail="Guwahati to Tawang" icon={Route} tone="bg-sky-100 text-sky-700" /><Stat label="Current risk" value="68 / 100" detail="High · rainfall" icon={Gauge} tone="bg-amber-100 text-amber-700" /><Stat label="ETA" value="11h 32m" detail="442 km remaining" icon={Activity} tone="bg-violet-100 text-violet-700" /></> : role === 'owner' ? <><Stat label="Total drivers" value="48" detail="6 pending approval" icon={Users} tone="bg-emerald-100 text-emerald-700" /><Stat label="Fleet vehicles" value="32" detail="24 assigned" icon={Truck} tone="bg-sky-100 text-sky-700" /><Stat label="Active shipments" value="19" detail="3 delayed" icon={Package} tone="bg-amber-100 text-amber-700" /><Stat label="Open obstacles" value="7" detail="2 critical" icon={AlertTriangle} tone="bg-red-100 text-red-700" /></> : <><Stat label="Transport entities" value="128" detail="Across 8 states" icon={Building2} tone="bg-sky-100 text-sky-700" /><Stat label="Active vehicles" value="247" detail="Realtime locations" icon={Truck} tone="bg-emerald-100 text-emerald-700" /><Stat label="Open incidents" value="23" detail="5 critical priority" icon={AlertTriangle} tone="bg-red-100 text-red-700" /><Stat label="Rescue teams" value="18" detail="12 available now" icon={ShieldCheck} tone="bg-amber-100 text-amber-700" /></>}</div>
        <PortalExperience role={role} />
        {role !== 'driver' && <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_0.8fr]"><section className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4"><div className="mb-3 flex items-center justify-between px-1"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">NER DIGITAL TWIN</p><h2 className="mt-1 text-lg font-bold">Live logistics network</h2></div><Link to={role === 'government' ? '/government/map' : '/owner/obstacles'} className="text-xs font-semibold text-emerald-700">Open map</Link></div><NERMap /></section><section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">FIELD SIGNALS</p><h2 className="mt-1 text-lg font-bold">Latest alerts</h2></div><span className="rounded-full bg-red-50 px-2 py-1 text-[10px] font-bold text-red-700">3 new</span></div><div className="mt-5 grid gap-4"><Alert title="Landslide reported" detail="NH-13 · Upper Assam corridor" severity="Critical" /><Alert title="Heavy rainfall detected" detail="West Kameng · 42 mm/hr" severity="High" /><Alert title="Vehicle inspection due" detail="OR-1907 · within 48 hours" severity="Medium" /></div></section></div>}
      </div>
    </main>
  </div>
}

function Alert({ title, detail, severity }: { title: string; detail: string; severity: string }) { return <div className="flex gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"><span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${severity === 'Critical' ? 'bg-red-100 text-red-700' : severity === 'High' ? 'bg-amber-100 text-amber-700' : 'bg-sky-100 text-sky-700'}`}><AlertTriangle size={15} /></span><div className="min-w-0"><p className="text-sm font-semibold">{title}</p><p className="mt-1 truncate text-xs text-slate-500">{detail}</p><p className="mt-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{severity} · 8 min ago</p></div></div> }
