import { useState } from 'react'
import { AuthError } from '../components/auth/AuthError'
import { useAuth } from '../contexts/useAuth'

export default function ForgotPasswordPage() {
  const { resetPasswordRequest } = useAuth()
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setMessage(null)

    if (!email.trim()) {
      setError('Please enter your email address.')
      return
    }

    setLoading(true)
    try {
      await resetPasswordRequest(email)
      setMessage('If an account exists for this email address, a password-reset link has been sent.')
      setEmail('')
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to send reset email.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl shadow-slate-200/60">
        <h1 className="text-2xl font-bold text-slate-900">Reset your password</h1>
        <p className="mt-2 text-sm text-slate-600">Enter the email associated with your account.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div className="space-y-2">
            <label htmlFor="reset-email" className="block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              id="reset-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
              placeholder="name@example.com"
            />
          </div>

          <AuthError message={error} />
          {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-400"
          >
            {loading ? 'SENDING...' : 'Send reset link'}
          </button>
        </form>

        <div className="mt-5 text-center text-sm text-slate-600">
          <a href="/login" className="font-medium text-emerald-700 hover:text-emerald-900">Back to login</a>
        </div>
      </div>
    </div>
  )
}
