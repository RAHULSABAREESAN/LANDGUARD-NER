// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from 'vitest'
import {
  approveDemoDriver,
  authenticateApprovedDemoDriver,
  createDemoDriver,
  getRegisteredDemoDriver,
  registerDemoOwner,
  updateRegisteredDemoDriverAvailability,
} from './demoRegistrationService'

describe('registered portal accounts', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('persists owner registration and allows the approved driver to sign in', async () => {
    const owner = await registerDemoOwner({
      organization: 'North East Freight Co.',
      registrationNumber: 'NER-2026-001',
      ownerName: 'Ravi Sharma',
      email: 'owner@north-east.example',
      phone: '9876543210',
      password: 'OrionOwner123!',
    })

    expect(owner.role).toBe('owner')
    expect(localStorage.getItem('orion_organization')).not.toBeNull()
    expect(localStorage.getItem('orion_demo_owner_account')).not.toBeNull()

    const driver = await createDemoDriver({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      phone: '9123456789',
      password: 'OrionDriver123!',
    })

    expect(driver.status).toBe('PENDING')
    approveDemoDriver(driver.id, 'APPROVED')

    const authenticatedDriver = await authenticateApprovedDemoDriver(
      driver.email,
      'OrionDriver123!',
    )

    expect(authenticatedDriver?.id).toBe(driver.id)
    expect(authenticatedDriver?.status).toBe('APPROVED')

    expect(getRegisteredDemoDriver(driver.id)?.status).toBe('APPROVED')
    updateRegisteredDemoDriverAvailability(driver.id, false)
    expect(getRegisteredDemoDriver(driver.id)?.isAvailable).toBe(false)
  })
})
