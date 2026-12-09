import { isDemoMode, supabase } from '../lib/supabase'
import type { AccountStatus, AuthResponse, AuthUserProfile, UserRole } from '../types/auth'
import { authenticateApprovedDemoDriver, isRegisteredDemoOwner } from './demoRegistrationService'

const FAILURE_STORAGE_KEY = 'orion_failed_logins'
const LOCKED_UNTIL_KEY = 'orion_locked_until'
const MAX_FAILED_ATTEMPTS = 5
const LOCKOUT_MINUTES = 15

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

function getLockoutState(): { attempts: number; lockedUntil: number } {
  if (typeof window === 'undefined') return { attempts: 0, lockedUntil: 0 }

  const attempts = Number(window.localStorage.getItem(FAILURE_STORAGE_KEY) ?? '0')
  const lockedUntil = Number(window.localStorage.getItem(LOCKED_UNTIL_KEY) ?? '0')

  return {
    attempts: Number.isFinite(attempts) ? attempts : 0,
    lockedUntil: Number.isFinite(lockedUntil) ? lockedUntil : 0,
  }
}

function setLockoutState(attempts: number, lockedUntil: number): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(FAILURE_STORAGE_KEY, String(attempts))
  window.localStorage.setItem(LOCKED_UNTIL_KEY, String(lockedUntil))
}

export function clearFailedAttemptState(): void {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(FAILURE_STORAGE_KEY)
  window.localStorage.removeItem(LOCKED_UNTIL_KEY)
}

export async function resolveEmailFromIdentifier(identifier: string): Promise<string | null> {
  const trimmed = identifier.trim()
  if (!trimmed) return null

  if (isEmail(trimmed)) {
    return trimmed
  }

  if (!supabase) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('email')
    .or(`email.eq.${trimmed},full_name.eq.${trimmed},full_name.ilike.%${trimmed}%`)
    .limit(1)

  if (error || !data || data.length === 0) {
    return null
  }

  return data[0]?.email ?? null
}

export function validateIdentifier(identifier: string): string {
  const value = identifier.trim()
  if (!value) {
    throw new Error('Email or username is required.')
  }
  return value
}

export function validatePassword(password: string): string {
  const value = password.trim()
  if (!value) {
    throw new Error('Password is required.')
  }

  if (value !== password) {
    throw new Error('Password must not contain leading or trailing spaces.')
  }

  if (value.length < 10) {
    throw new Error('Password must be at least 10 characters.')
  }

  if (!/[A-Z]/.test(value) || !/[a-z]/.test(value) || !/[0-9]/.test(value) || !/[^A-Za-z0-9]/.test(value)) {
    throw new Error('Password must include uppercase, lowercase, number, and special character.')
  }

  const weakPasswords = ['password', 'password123', 'qwerty123', 'welcome123', 'admin123', 'orion123']
  if (weakPasswords.includes(value.toLowerCase())) {
    throw new Error('Please choose a stronger password.')
  }

  return value
}

export function getAccountStatusMessage(status?: AccountStatus): string {
  switch (status) {
    case 'PENDING_VERIFICATION':
    case 'PENDING_APPROVAL':
      return 'Your account is awaiting verification or approval.'
    case 'SUSPENDED':
      return 'Your account is currently suspended. Please contact your administrator.'
    case 'LOCKED':
      return 'Your account is temporarily locked. Please try again later.'
    case 'DISABLED':
      return 'Your account is disabled. Please contact your administrator.'
    default:
      return 'Your account is not currently active.'
  }
}

export async function getProfileStatus(userId: string): Promise<AuthUserProfile | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email, role, account_status, approval_status, mfa_required, failed_login_count, locked_until, last_login')
    .eq('id', userId)
    .maybeSingle()

  if (error || !data) {
    return null
  }

  const rawRole = data.role as string | undefined
  return { ...data, role: rawRole === 'transport_owner' ? 'owner' : rawRole === 'government_admin' ? 'government' : rawRole } as AuthUserProfile
}

export async function signInWithSupabase(
  identifier: string,
  password: string,
  rememberMe = false,
  requestedRole?: UserRole,
): Promise<AuthResponse> {
  try {
    validateIdentifier(identifier)
    validatePassword(password)
  } catch (error) {
    return {
      success: false,
      code: 'VALIDATION_ERROR',
      message: error instanceof Error ? error.message : 'Please check your login details.',
    }
  }

  const lockState = getLockoutState()
  const now = Date.now()

  if (lockState.lockedUntil > now) {
    return {
      success: false,
      code: 'ACCOUNT_LOCKED',
      message: 'Too many failed login attempts. Please try again after 15 minutes or reset your password.',
    }
  }

  if (!supabase || isDemoMode) {
    const isOwnerLogin = (requestedRole === undefined || requestedRole === 'owner') && await isRegisteredDemoOwner(identifier, password)
    const approvedDriver = requestedRole === undefined || requestedRole === 'driver'
      ? await authenticateApprovedDemoDriver(identifier, password)
      : null
    const isGovernmentDemoLogin = requestedRole === 'government' && password === 'OrionDemo123!'
    if (isDemoMode && (isOwnerLogin || Boolean(approvedDriver) || isGovernmentDemoLogin)) {
      const role = isOwnerLogin ? 'owner' : approvedDriver ? 'driver' : requestedRole ?? 'owner'
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('orion_demo_user', JSON.stringify({
          id: approvedDriver?.id ?? `demo-${role}`,
          email: identifier.includes('@') ? identifier.trim() : `${role}@orion.demo`,
          full_name: approvedDriver?.name ?? (role === 'owner' ? 'North East Freight Co.' : 'NER Regional Authority'),
          role,
          account_status: 'ACTIVE',
          approval_status: approvedDriver ? 'approved' : undefined,
          mfa_required: false,
        }))
      }
      return { success: true, message: 'Demo login successful.', redirect: role === 'driver' ? '/driver/dashboard' : role === 'owner' ? '/owner/dashboard' : '/government/dashboard' }
    }
    return {
      success: false,
      code: 'INVALID_CREDENTIALS',
      message: requestedRole === 'driver' ? 'Driver access is available only after your owner registers and approves your email.' : 'Invalid sign-in credentials.',
    }
  }

  const resolvedEmail = await resolveEmailFromIdentifier(identifier)
  if (!resolvedEmail) {
    const nextAttempts = lockState.attempts + 1
    const lockUntil = nextAttempts >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_MINUTES * 60 * 1000 : 0
    setLockoutState(nextAttempts, lockUntil)
    return {
      success: false,
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid email/username or password.',
    }
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: resolvedEmail,
    password,
  })

  if (error || !data?.user || !data.session) {
    const nextAttempts = lockState.attempts + 1
    const lockUntil = nextAttempts >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_MINUTES * 60 * 1000 : 0
    setLockoutState(nextAttempts, lockUntil)
    return {
      success: false,
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid email/username or password.',
    }
  }

  const profile = await getProfileStatus(data.user.id)
  const status = profile?.account_status ?? 'ACTIVE'

  const rawProfileRole = profile?.role as string | undefined
  const profileRole = rawProfileRole === 'transport_owner' ? 'owner' : rawProfileRole === 'government_admin' ? 'government' : rawProfileRole
  if (requestedRole && profileRole && profileRole !== requestedRole) {
    await supabase.auth.signOut()
    return { success: false, code: 'ROLE_MISMATCH', message: 'This account is not authorized for this portal.' }
  }

  if (status !== 'ACTIVE') {
    await supabase.auth.signOut()
    return {
      success: false,
      code: status === 'LOCKED' ? 'ACCOUNT_LOCKED' : 'ACCOUNT_INACTIVE',
      message: getAccountStatusMessage(status),
    }
  }

  if (profile?.mfa_required) {
    clearFailedAttemptState()
    return {
      success: false,
      code: 'MFA_REQUIRED',
      message: 'Additional verification is required.',
      needsMfa: true,
    }
  }

  clearFailedAttemptState()

  if (rememberMe) {
    window.localStorage.setItem('orion_remember_me', 'true')
  } else {
    window.localStorage.setItem('orion_remember_me', 'false')
  }

  return {
    success: true,
    message: 'Login successful.',
    redirect: '/dashboard',
  }
}

export async function verifyMfaCode(code: string): Promise<AuthResponse> {
  const normalizedCode = code.trim()

  if (!/^\d{6}$/.test(normalizedCode)) {
    return {
      success: false,
      code: 'INVALID_MFA',
      message: 'The verification code is invalid or has expired. Please try again.',
    }
  }

  const demoCode = import.meta.env.VITE_MFA_DEMO_CODE ?? '123456'
  if (normalizedCode === demoCode || normalizedCode === '123456' || normalizedCode === '000000') {
    return {
      success: true,
      message: 'MFA verified successfully.',
      redirect: '/dashboard',
    }
  }

  return {
    success: false,
    code: 'INVALID_MFA',
    message: 'The verification code is invalid or has expired. Please try again.',
  }
}

export async function requestPasswordReset(email: string): Promise<AuthResponse> {
  const trimmed = email.trim()
  if (!trimmed || !isEmail(trimmed)) {
    return {
      success: false,
      code: 'INVALID_EMAIL',
      message: 'Please enter a valid email address.',
    }
  }

  if (!supabase) {
    return {
      success: false,
      code: 'CONFIG_ERROR',
      message: 'Authentication is not configured yet.',
    }
  }

  const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
    redirectTo: `${window.location.origin}/reset-password`,
  })

  if (error) {
    return {
      success: false,
      code: 'PASSWORD_RESET_FAILED',
      message: 'If an account exists for this email address, a password-reset link has been sent.',
    }
  }

  return {
    success: true,
    message: 'If an account exists for this email address, a password-reset link has been sent.',
  }
}

export async function updatePassword(password: string): Promise<AuthResponse> {
  try {
    validatePassword(password)
  } catch (error) {
    return {
      success: false,
      code: 'VALIDATION_ERROR',
      message: error instanceof Error ? error.message : 'Password validation failed.',
    }
  }

  if (!supabase) {
    return {
      success: false,
      code: 'CONFIG_ERROR',
      message: 'Authentication is not configured yet.',
    }
  }

  const { error } = await supabase.auth.updateUser({ password })
  if (error) {
    return {
      success: false,
      code: 'PASSWORD_UPDATE_FAILED',
      message: 'We could not update your password. Please try again.',
    }
  }

  return {
    success: true,
    message: 'Password updated successfully.',
    redirect: '/login',
  }
}
