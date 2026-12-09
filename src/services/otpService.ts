const OTP_KEY = 'orion_demo_owner_otp'
const OTP_EXPIRY_MS = 10 * 60 * 1000

export async function sendOwnerOtp(recipient: string, channel: 'email' | 'sms'): Promise<{ demo: boolean; message: string }> {
  const endpoint = import.meta.env.VITE_OTP_PROVIDER_URL
  if (endpoint) {
    const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recipient, channel, purpose: 'owner_registration' }) })
    if (!response.ok) throw new Error('Unable to send OTP. Please try again.')
    return { demo: false, message: `OTP sent to your ${channel === 'sms' ? 'mobile number' : 'email address'}.` }
  }
  const code = '123456'
  sessionStorage.setItem(OTP_KEY, JSON.stringify({ code, recipient, expiresAt: Date.now() + OTP_EXPIRY_MS }))
  return { demo: true, message: `Standard demo OTP: ${code}. No real message was sent because VITE_OTP_PROVIDER_URL is not configured.` }
}

export function verifyDemoOwnerOtp(recipient: string, code: string): boolean {
  try { const value = JSON.parse(sessionStorage.getItem(OTP_KEY) ?? '{}') as { code?: string; recipient?: string; expiresAt?: number }; return value.code === code.trim() && value.recipient === recipient && Number(value.expiresAt) > Date.now() } catch { return false }
}
