const DEFAULT_TIMEOUT_MINUTES = Number(import.meta.env.VITE_SESSION_TIMEOUT_MINUTES ?? 30)
const REMEMBER_ME_KEY = 'orion_remember_me'
const ACTIVITY_KEY = 'orion_last_activity'

export function getSessionTimeoutMinutes(): number {
  const parsed = Number(import.meta.env.VITE_SESSION_TIMEOUT_MINUTES ?? DEFAULT_TIMEOUT_MINUTES)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_TIMEOUT_MINUTES
}

export function getRememberMePreference(): boolean {
  if (typeof window === 'undefined') return false
  const value = window.localStorage.getItem(REMEMBER_ME_KEY)
  return value === 'true'
}

export function setRememberMePreference(enabled: boolean): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(REMEMBER_ME_KEY, String(enabled))
}

export function updateLastActivity(): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(ACTIVITY_KEY, String(Date.now()))
}

export function getLastActivity(): number {
  if (typeof window === 'undefined') return Date.now()
  const value = Number(window.localStorage.getItem(ACTIVITY_KEY) ?? Date.now())
  return Number.isFinite(value) ? value : Date.now()
}

export function registerInactivityMonitor(onExpired: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined

  const timeoutMs = getSessionTimeoutMinutes() * 60 * 1000
  const resetTimer = () => {
    updateLastActivity()
    window.clearTimeout((window as typeof window & { __orion_inactivity_timer?: number }).__orion_inactivity_timer)
    ;(window as typeof window & { __orion_inactivity_timer?: number }).__orion_inactivity_timer = window.setTimeout(() => {
      onExpired()
    }, timeoutMs)
  }

  const events = ['click', 'keydown', 'mousemove', 'touchstart', 'scroll', 'pointerdown']
  events.forEach((event) => window.addEventListener(event, resetTimer, true))

  resetTimer()

  return () => {
    events.forEach((event) => window.removeEventListener(event, resetTimer, true))
    window.clearTimeout((window as typeof window & { __orion_inactivity_timer?: number }).__orion_inactivity_timer)
  }
}
