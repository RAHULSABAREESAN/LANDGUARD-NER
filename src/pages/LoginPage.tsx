import { ShieldCheck } from 'lucide-react'
import { LoginForm } from '../components/auth/LoginForm'
import { NERMap } from '../components/maps/NERMap'

export default function LoginPage() {
  return (
    <main className="min-h-screen overflow-x-hidden bg-slate-100 bg-[radial-gradient(circle_at_top,_#ecfdf5,_#f8fafc_45%,_#e2e8f0)]">
      <div className="mx-auto grid min-h-screen w-full max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-8 lg:px-8 lg:py-8">
        <section className="flex w-full justify-center">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/60 sm:p-7 lg:p-8">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">ORION</p>
                <h1 className="text-lg font-bold text-slate-900">Secure Access</h1>
              </div>
            </div>

            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">SIGN IN</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Welcome Back</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                AI-based smart logistics and accessibility intelligence platform.
              </p>
            </div>

            <LoginForm />
          </div>
        </section>

        <section className="w-full overflow-hidden">
          <div className="mb-3 flex items-center justify-between gap-2 px-1">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-500">NER</p>
              <h3 className="text-xl font-bold text-slate-900">North Eastern Region</h3>
            </div>
            <div className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-700">
              Live GIS
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-200/60 sm:p-3">
            <NERMap />
          </div>
        </section>
      </div>
    </main>
  )
}
