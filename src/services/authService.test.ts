// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from 'vitest'
import { isRegisteredDemoOwner, registerDemoOwner } from './demoRegistrationService'
import { signInWithSupabase } from './authService'

describe('demo authentication', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('accepts a registered owner through the generic login flow', async () => {
    await registerDemoOwner({
      organization: 'North East Freight Co.',
      registrationNumber: 'NER-2026-001',
      ownerName: 'Ravi Sharma',
      email: 'owner@example.com',
      phone: '9876543210',
      password: 'OrionOwner123!',
    })

    expect(await isRegisteredDemoOwner('owner@example.com', 'OrionOwner123!')).toBe(true)
    const result = await signInWithSupabase('owner@example.com', 'OrionOwner123!')

    expect(result.success).toBe(true)
    expect(result.redirect).toBe('/owner/dashboard')
  })
})
