import { useCallback, useEffect, useMemo, useState } from 'react'
import { isDemoMode, supabase } from '../lib/supabase'
import {
  clearFailedAttemptState,
  requestPasswordReset,
  signInWithSupabase,
  updatePassword as updatePasswordWithSupabase,
  verifyMfaCode,
} from '../services/authService'
import { getRememberMePreference, registerInactivityMonitor, setRememberMePreference } from '../utils/sessionManager'
import type { AuthContextType, AuthUserProfile, UserRole } from '../types/auth'
import { AuthContext } from './authContextValue'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUserProfile | null>(null)
  const [session, setSession] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [pendingMfa, setPendingMfa] = useState<{ email: string; session: any | null } | null>(null)

  const hydrateUser = useCallback(async (authUser: any | null) => {
    if (!authUser) {
      setUser(null)
      return
    }

    if (isDemoMode && typeof window !== 'undefined') {
      const demoUser = window.localStorage.getItem('orion_demo_user')
      setUser(demoUser ? JSON.parse(demoUser) as AuthUserProfile : null)
      return
    }

    if (!supabase) {
      setUser(null)
      return
    }

    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, account_status, approval_status, mfa_required, last_login')
      .eq('id', authUser.id)
      .maybeSingle()

    const profile = data ?? {
      id: authUser.id,
      email: authUser.email ?? '',
      full_name: authUser.user_metadata?.full_name ?? authUser.email ?? '',
      account_status: 'ACTIVE',
      mfa_required: false,
    }

    const rawRole = (profile as { role?: string }).role
    setUser({ ...profile, role: rawRole === 'transport_owner' ? 'owner' : rawRole === 'government_admin' ? 'government' : rawRole } as AuthUserProfile)
  }, [])

  const signOut = useCallback(async () => {
    if (!isDemoMode && supabase) {
      await supabase.auth.signOut()
    }
    setSession(null)
    setUser(null)
    setPendingMfa(null)
    clearFailedAttemptState()
    if (typeof window !== 'undefined') window.localStorage.removeItem('orion_demo_user')
  }, [])

  useEffect(() => {
    let cancelled = false

    async function bootstrap() {
      if (!supabase || isDemoMode) {
        if (typeof window !== 'undefined') {
          const demoUser = window.localStorage.getItem('orion_demo_user')
          if (demoUser) {
            const parsedUser = JSON.parse(demoUser) as AuthUserProfile
            setUser(parsedUser)
            setSession({ user: { id: parsedUser.id } })
          }
        }
        setLoading(false)
        return
      }

      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession()

      if (!cancelled) {
        setSession(currentSession)
        if (currentSession?.user) {
          await hydrateUser(currentSession.user)
        }
        setLoading(false)
      }

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
        if (cancelled) return

        setSession(nextSession)
        if (nextSession?.user) {
          await hydrateUser(nextSession.user)
        } else {
          setUser(null)
        }
      })

      return subscription
    }

    let subscriptionCleanup: (() => void) | undefined

    bootstrap().then((subscription) => {
      subscriptionCleanup = subscription?.unsubscribe ?? undefined
    })

    return () => {
      cancelled = true
      subscriptionCleanup?.()
    }
  }, [hydrateUser])

  useEffect(() => {
    if (!session || !user) {
      return undefined
    }

    const stopMonitoring = registerInactivityMonitor(async () => {
      await signOut()
      window.location.href = '/login'
    })

    return () => stopMonitoring()
  }, [session, user, signOut])

  const signIn = useCallback(async (identifier: string, password: string, rememberMe = getRememberMePreference(), requestedRole?: UserRole) => {
    const result = await signInWithSupabase(identifier, password, rememberMe, requestedRole)

    if (!result.success && result.code === 'MFA_REQUIRED') {
      setPendingMfa({ email: identifier.trim(), session: session })
      return
    }

    if (result.success) {
      setRememberMePreference(rememberMe)
      clearFailedAttemptState()
      const nextSession = isDemoMode
        ? { user: { id: `demo-${requestedRole ?? 'owner'}` } }
        : supabase
          ? (await supabase.auth.getSession()).data.session
          : null
      setSession(nextSession)
      if (nextSession?.user) {
        await hydrateUser(nextSession.user)
      }
      setPendingMfa(null)
      return
    }

    throw new Error(result.message)
  }, [hydrateUser, session])

  const verifyMfa = useCallback(async (code: string) => {
    const result = await verifyMfaCode(code)
    if (result.success) {
      setPendingMfa(null)
      return
    }

    throw new Error(result.message)
  }, [])

  const resetPasswordRequest = useCallback(async (email: string) => {
    const result = await requestPasswordReset(email)
    if (!result.success) {
      throw new Error(result.message)
    }
  }, [])

  const updatePassword = useCallback(async (password: string) => {
    const result = await updatePasswordWithSupabase(password)
    if (!result.success) {
      throw new Error(result.message)
    }
  }, [])

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      session,
      loading,
      pendingMfa,
      signIn,
      signOut,
      verifyMfa,
      resetPasswordRequest,
      updatePassword,
    }),
    [loading, pendingMfa, session, signIn, signOut, user, verifyMfa, resetPasswordRequest, updatePassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
