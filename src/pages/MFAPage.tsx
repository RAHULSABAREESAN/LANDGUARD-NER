import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthError } from '../components/auth/AuthError'
import { useAuth } from '../contexts/useAuth'

export default function MFAPage() {
  const navigate = useNavigate()
  const { verifyMfa, pendingMfa } = useAuth()
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    if (!code.trim() || !/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit verification code from your authenticator app.')
      return
    }

    setLoading(true)
    try {
      await verifyMfa(code)
      navigate('/dashboard')
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'The verification code is invalid or has expired. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl shadow-slate-200/60">
        <p className="text-sm font-medium uppercase tracking-[0.25em] text-emerald-700">Verification</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Two-step authentication</h1>
        <p className="mt-3 text-sm text-slate-600">Enter the 6-digit verification code from your authenticator app.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div className="space-y-2">
            <label htmlFor="mfa-code" className="block text-sm font-medium text-slate-700">
              Verification code
            </label>
            <input
              id="mfa-code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-center text-lg tracking-[0.45em] outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
            />
          </div>

          <AuthError message={error} />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-400"
          >
            {loading ? 'VERIFYING...' : 'Verify code'}
          </button>
        </form>

        {pendingMfa && (
          <p className="mt-4 text-center text-xs text-slate-500">For: {pendingMfa.email}</p>
        )}
      </div>
    </div>
  )
}
