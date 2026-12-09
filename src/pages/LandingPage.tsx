import { ArrowRight, Building2, ShieldCheck, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'

const portals = [
  { role: 'driver', title: 'Driver Portal', description: 'Manage trips, navigate safely, and report road obstacles from the field.', icon: Truck, color: 'emerald' },
  { role: 'owner', title: 'Owner / Logistics', description: 'Approve drivers, assign vehicles, monitor shipments, and respond to incidents.', icon: Building2, color: 'amber' },
  { role: 'government', title: 'Government Command', description: 'Monitor the NER transport network, coordinate rescue, and verify clearances.', icon: ShieldCheck, color: 'sky' },
] as const

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-x-hidden bg-slate-950 text-white">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col justify-between px-5 py-8 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl border border-emerald-400/40 bg-emerald-400/10 text-emerald-300"><ShieldCheck size={20} /></div>
            <div><p className="text-lg font-extrabold tracking-[0.22em]">ORION</p><p className="text-[10px] uppercase tracking-[0.2em] text-slate-400">NER intelligence platform</p></div>
          </div>
          <span className="hidden rounded-full border border-slate-700 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-slate-400 sm:block">Secure transport network</span>
        </header>

        <section className="py-16 lg:py-20">
          <div className="max-w-3xl">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.28em] text-emerald-300">North Eastern Region · Connected response</p>
            <h1 className="max-w-2xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">Move essential goods with clarity.</h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">One secure command layer for drivers, transport owners, and government teams operating across the NER.</p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {portals.map(({ role, title, description, icon: Icon, color }) => (
              <Link key={role} to={`/login/${role}`} className="group flex min-h-56 flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-6 transition duration-200 hover:-translate-y-1 hover:border-emerald-400/60 hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-300">
                <div>
                  <div className={`mb-7 grid h-11 w-11 place-items-center rounded-xl ${color === 'emerald' ? 'bg-emerald-400/15 text-emerald-300' : color === 'amber' ? 'bg-amber-400/15 text-amber-300' : 'bg-sky-400/15 text-sky-300'}`}><Icon size={21} /></div>
                  <h2 className="text-xl font-bold">{title}</h2>
                  <p className="mt-3 text-sm leading-6 text-slate-400">{description}</p>
                </div>
                <span className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-emerald-300">Enter portal <ArrowRight size={16} className="transition group-hover:translate-x-1" /></span>
              </Link>
            ))}
          </div>
        </section>

        <footer className="flex flex-col gap-2 border-t border-slate-800 pt-5 text-[10px] uppercase tracking-[0.16em] text-slate-500 sm:flex-row sm:justify-between"><span>ORION / Smart logistics + accessibility intelligence</span><span>Supabase secured · PostGIS ready</span></footer>
      </div>
    </main>
  )
}
