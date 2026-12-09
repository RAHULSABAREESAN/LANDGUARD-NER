import { ArrowLeft, Building2, ShieldCheck, Truck } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/useAuth'
import { LoginForm } from '../components/auth/LoginForm'
import type { UserRole } from '../types/auth'
import { registerDemoOwner } from '../services/demoRegistrationService'

const portalCopy: Record<UserRole, { title: string; eyebrow: string; description: string; icon: typeof Truck; accent: string }> = {
  driver: { title: 'Driver sign in', eyebrow: 'FIELD OPERATIONS', description: 'Access your assigned trip, live route intelligence, and secure obstacle reporting.', icon: Truck, accent: 'emerald' },
  owner: { title: 'Owner sign in', eyebrow: 'FLEET OPERATIONS', description: 'Review your fleet, approve drivers, assign shipments, and respond to live incidents.', icon: Building2, accent: 'amber' },
  government: { title: 'Government sign in', eyebrow: 'REGIONAL COMMAND', description: 'Monitor transport entities, coordinate rescue operations, and verify incident clearance.', icon: ShieldCheck, accent: 'sky' },
}

export default function PortalLoginPage() {
  const { role: routeRole } = useParams()
  const role = (routeRole && routeRole in portalCopy ? routeRole : 'driver') as UserRole
  const copy = portalCopy[role]
  const Icon = copy.icon
  const { user } = useAuth()

  if (user) {
    return <Navigate to={user.role === 'driver' ? '/driver/dashboard' : user.role === 'owner' ? '/owner/dashboard' : '/government/dashboard'} replace />
  }

  if (role === 'owner') return <OwnerAccessScreen />

  return (
    <main className="min-h-screen bg-slate-100 bg-[radial-gradient(circle_at_top_right,_#d9f7e9,_#f8fafc_45%,_#e2e8f0)] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <div className="mx-auto grid min-h-[calc(100vh-3rem)] w-full max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-300/40 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="hidden flex-col justify-between bg-slate-950 p-10 text-white lg:flex xl:p-14">
          <div><Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-300 transition hover:text-white"><ArrowLeft size={16} /> All portals</Link><div className={`mt-24 grid h-14 w-14 place-items-center rounded-2xl ${copy.accent === 'emerald' ? 'bg-emerald-400/15 text-emerald-300' : copy.accent === 'amber' ? 'bg-amber-400/15 text-amber-300' : 'bg-sky-400/15 text-sky-300'}`}><Icon size={26} /></div><p className="mt-8 text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">{copy.eyebrow}</p><h1 className="mt-3 text-4xl font-extrabold leading-tight">{copy.title}</h1><p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">{copy.description}</p></div>
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">ORION · NER transport intelligence</p>
        </section>

        <section className="flex items-center p-5 sm:p-10 lg:p-14">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-8 flex items-center justify-between lg:hidden"><Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600"><ArrowLeft size={16} /> All portals</Link><div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><Icon size={19} /></div></div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-700">{copy.eyebrow}</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950">{copy.title}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">Use your authorized ORION account to continue.</p>
            <div className="mt-8"><LoginForm role={role} /></div>
            <p className="mt-8 text-center text-xs leading-5 text-slate-500">{role === 'driver' ? 'Driver access is granted only after your organization owner adds and approves your email.' : role === 'government' ? <>Demo mode password: <strong className="font-semibold text-slate-700">OrionDemo123!</strong></> : null}</p>
          </div>
        </section>
      </div>
    </main>
  )
}

function OwnerAccessScreen() {
  const [view, setView] = useState<'signin' | 'register'>('signin')
  return <main className="grid min-h-screen place-items-center bg-slate-100 px-5 py-8"><section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-300/40 sm:p-10"><p className="text-center text-xs font-bold uppercase tracking-[.22em] text-emerald-700">ORION · FLEET OPERATIONS</p><h1 className="mt-4 text-center text-4xl font-extrabold text-slate-950">{view === 'signin' ? 'Sign in' : 'Register'}</h1>{view === 'signin' ? <><div className="mt-8"><LoginForm role="owner" identifierLabel="Organization mail-id" identifierPlaceholder="Organization mail-id" /></div><button onClick={() => setView('register')} className="mt-5 w-full text-center text-sm text-slate-600">Don&apos;t have an account? <span className="font-bold text-blue-600">Register</span></button></> : <><OrganizationRegistration /><button onClick={() => setView('signin')} className="mt-5 w-full text-center text-sm text-slate-600">Already registered? <span className="font-bold text-blue-600">Sign in</span></button></>}</section></main>
}

function OrganizationRegistration() {
  const [registered, setRegistered] = useState(() => Boolean(localStorage.getItem('orion_demo_owner_account')))
  const [registrationError, setRegistrationError] = useState('')
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setRegistrationError('')
    const form = new FormData(event.currentTarget)
    try {
      await registerDemoOwner({
        organization: String(form.get('organization')),
        registrationNumber: String(form.get('registration')),
        ownerName: String(form.get('ownerName')),
        email: String(form.get('email')),
        phone: String(form.get('phone')),
        password: String(form.get('password')),
      })
      setRegistered(true)
      window.setTimeout(() => window.location.assign('/login/owner'), 700)
    } catch (error) {
      setRegistrationError(error instanceof Error ? error.message : 'Unable to register the organization.')
    }
  }
  if (registered) return <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">Organization and owner credentials saved. Sign in to manage your fleet.</div>
  return <form onSubmit={submit} className="mt-8 grid gap-4"><label className="text-sm font-medium text-slate-700">Organization name<input name="organization" required className="control mt-2" /></label><label className="text-sm font-medium text-slate-700">Owner of organization name<input name="ownerName" required className="control mt-2" /></label><label className="text-sm font-medium text-slate-700">Mail-id of organization<input name="email" type="email" required className="control mt-2" /></label><label className="text-sm font-medium text-slate-700">Owner's mobile no.<input name="phone" type="tel" required className="control mt-2" /></label><label className="text-sm font-medium text-slate-700">Business registration number<input name="registration" required className="control mt-2" /></label><label className="text-sm font-medium text-slate-700">Password<input name="password" type="password" autoComplete="new-password" required minLength={10} className="control mt-2" /></label>{registrationError && <p role="alert" className="text-sm font-medium text-red-700">{registrationError}</p>}<button className="min-h-12 rounded-full bg-gradient-to-r from-blue-600 to-blue-500 px-4 text-sm font-bold text-white">REGISTER</button></form>
}
