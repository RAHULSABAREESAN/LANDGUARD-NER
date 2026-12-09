import { Loader2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/useAuth'
import { FormError } from './FormError'
import { PasswordInput } from './PasswordInput'
import type { UserRole } from '../../types/auth'

type FieldErrors = {
  identifier?: string
  password?: string
}

export function LoginForm({ role, identifierLabel = 'Email or Username', identifierPlaceholder = 'Enter your email or username' }: { role?: UserRole; identifierLabel?: string; identifierPlaceholder?: string }) {
  const navigate = useNavigate()
  const { signIn, pendingMfa } = useAuth()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [authError, setAuthError] = useState<string>('')
  const [touched, setTouched] = useState({ identifier: false, password: false })

  useEffect(() => {
    if (pendingMfa) {
      navigate('/mfa')
    }
  }, [navigate, pendingMfa])

  const fieldErrors = useMemo<FieldErrors>(() => {
    const nextErrors: FieldErrors = {}
    const trimmedIdentifier = identifier.trim()
    const trimmedPassword = password.trim()

    if (touched.identifier && !trimmedIdentifier) {
      nextErrors.identifier = 'Please enter your email or username.'
    } else if (touched.identifier && trimmedIdentifier.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedIdentifier)) {
      nextErrors.identifier = 'Please enter a valid email address.'
    }

    if (touched.password && !trimmedPassword) {
      nextErrors.password = 'Please enter your password.'
    }

    return nextErrors
  }, [identifier, password, touched])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAuthError('')

    const nextTouched = { identifier: true, password: true }
    setTouched(nextTouched)

    if (!identifier.trim()) {
      return
    }

    if (!password.trim()) {
      return
    }

    if (identifier.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier.trim())) {
      return
    }

    setSubmitting(true)

    try {
      await signIn(identifier, password, rememberMe, role)
      navigate(role === 'driver' ? '/driver/dashboard' : role === 'owner' ? '/owner/dashboard' : role === 'government' ? '/government/dashboard' : '/dashboard')
    } catch (submitError) {
      setAuthError(submitError instanceof Error ? submitError.message : 'Invalid email/username or password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full space-y-5">
      <div className="space-y-2">
        <label htmlFor="identifier" className="block text-sm font-medium text-slate-700">
          {identifierLabel}
        </label>
        <input
          id="identifier"
          name="identifier"
          type="text"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          onBlur={() => setTouched((current) => ({ ...current, identifier: true }))}
          placeholder={identifierPlaceholder}
          autoComplete="username"
          aria-invalid={Boolean(fieldErrors.identifier)}
          aria-describedby={fieldErrors.identifier ? 'identifier-error' : undefined}
          className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition duration-200 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
        />
        <FormError id="identifier-error" message={fieldErrors.identifier} />
      </div>

      <PasswordInput
        id="password"
        label="Password"
        value={password}
        onChange={setPassword}
        onBlur={() => setTouched((current) => ({ ...current, password: true }))}
        placeholder="Enter your password"
        autoComplete="current-password"
        required
        error={fieldErrors.password}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <label className="inline-flex min-h-[20px] items-center gap-2 text-slate-600">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span>Remember me</span>
        </label>

        <a
          href="/forgot-password"
          className="rounded-md px-1 py-1 text-sm font-medium text-emerald-700 transition hover:text-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-300"
        >
          Forgot password?
        </a>
      </div>

      <div className="min-h-[24px]">
        {authError ? (
          <div role="alert" aria-live="assertive" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
            {authError}
          </div>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full min-h-[46px] rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold tracking-[0.08em] text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? (
          <span className="inline-flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            SIGNING IN...
          </span>
        ) : (
          'LOGIN'
        )}
      </button>
    </form>
  )
}
