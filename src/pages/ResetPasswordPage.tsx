import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthError } from '../components/auth/AuthError'
import { PasswordInput } from '../components/auth/PasswordInput'
import { useAuth } from '../contexts/useAuth'

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const { updatePassword } = useAuth()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    if (!password.trim()) {
      setError('Please enter a new password.')
      return
    }

    setLoading(true)
    try {
      await updatePassword(password)
      navigate('/login')
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to update password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl shadow-slate-200/60">
        <h1 className="text-2xl font-bold text-slate-900">Create a new password</h1>
        <p className="mt-2 text-sm text-slate-600">Use a strong password with at least 10 characters and a mix of symbols and numbers.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <PasswordInput
            id="new-password"
            label="New password"
            value={password}
            onChange={setPassword}
            placeholder="Orion@2026Secure"
            autoComplete="new-password"
            required
          />

          <AuthError message={error} />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-400"
          >
            {loading ? 'UPDATING...' : 'Update password'}
          </button>
        </form>
      </div>
    </div>
  )
}
