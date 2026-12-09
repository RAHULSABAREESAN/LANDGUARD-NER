export type DemoDriverStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'

export type DemoDriverRecord = {
  id: string
  name: string
  email: string
  phone: string
  passwordHash: string
  status: DemoDriverStatus
  isAvailable?: boolean
  createdAt: string
}

export type DemoOwnerAccount = {
  id: string
  organization: string
  registrationNumber: string
  ownerName: string
  email: string
  phone: string
  passwordHash: string
  role: 'owner'
  accountStatus: 'ACTIVE'
}

type RegisterOwnerInput = {
  organization: string
  registrationNumber: string
  ownerName: string
  email: string
  phone: string
  password: string
}

const OWNER_ACCOUNT_KEY = 'orion_demo_owner_account'
const ORGANIZATION_KEY = 'orion_organization'
const DRIVERS_KEY = 'orion_org_drivers'

function read<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch {
    return fallback
  }
}

function write<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value))
}

async function hash(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export async function registerDemoOwner(input: RegisterOwnerInput): Promise<DemoOwnerAccount> {
  const email = input.email.trim().toLowerCase()
  if (!email || !input.password) throw new Error('Owner email and password are required.')

  const account: DemoOwnerAccount = {
    id: `owner-${Date.now()}`,
    organization: input.organization.trim(),
    registrationNumber: input.registrationNumber.trim(),
    ownerName: input.ownerName.trim(),
    email,
    phone: input.phone.trim(),
    passwordHash: await hash(input.password),
    role: 'owner',
    accountStatus: 'ACTIVE',
  }

  write(ORGANIZATION_KEY, {
    name: account.organization,
    registration: account.registrationNumber,
    ownerName: account.ownerName,
    email: account.email,
    phone: account.phone,
  })
  write(OWNER_ACCOUNT_KEY, account)
  window.dispatchEvent(new Event('orion-owner-registration'))
  return account
}

export async function isRegisteredDemoOwner(email: string, password: string): Promise<boolean> {
  const account = read<DemoOwnerAccount | null>(OWNER_ACCOUNT_KEY, null)
  if (!account) return false

  return account.email === email.trim().toLowerCase()
    && account.passwordHash === await hash(password)
}

export async function createDemoDriver(input: {
  name: string
  email: string
  phone: string
  password: string
}): Promise<DemoDriverRecord> {
  const email = input.email.trim().toLowerCase()
  const drivers = read<DemoDriverRecord[]>(DRIVERS_KEY, [])
  if (drivers.some((driver) => driver.email.toLowerCase() === email)) {
    throw new Error('A driver with this email already exists.')
  }

  const driver: DemoDriverRecord = {
    id: `DRV-${Date.now().toString().slice(-6)}`,
    name: input.name.trim(),
    email,
    phone: input.phone.trim(),
    passwordHash: await hash(input.password),
    status: 'PENDING',
    isAvailable: true,
    createdAt: new Date().toISOString(),
  }

  write(DRIVERS_KEY, [...drivers, driver])
  window.dispatchEvent(new Event('orion-drivers'))
  return driver
}

export function approveDemoDriver(id: string, status: DemoDriverStatus): DemoDriverRecord | null {
  const drivers = read<DemoDriverRecord[]>(DRIVERS_KEY, [])
  const updated = drivers.map((driver) => driver.id === id ? { ...driver, status } : driver)
  if (updated.length === drivers.length && updated.some((driver, index) => driver !== drivers[index])) {
    write(DRIVERS_KEY, updated)
    window.dispatchEvent(new Event('orion-drivers'))
  }
  return updated.find((driver) => driver.id === id) ?? null
}

export async function authenticateApprovedDemoDriver(email: string, password: string): Promise<DemoDriverRecord | null> {
  const candidate = read<DemoDriverRecord[]>(DRIVERS_KEY, []).find(
    (driver) => driver.email.toLowerCase() === email.trim().toLowerCase(),
  )
  if (!candidate || candidate.status !== 'APPROVED') return null
  return candidate.passwordHash === await hash(password) ? candidate : null
}

export function getRegisteredDemoOwner(): DemoOwnerAccount | null {
  return read<DemoOwnerAccount | null>(OWNER_ACCOUNT_KEY, null)
}

export function getRegisteredDemoDrivers(): DemoDriverRecord[] {
  return read<DemoDriverRecord[]>(DRIVERS_KEY, [])
}

export function getRegisteredDemoDriver(id: string): DemoDriverRecord | null {
  return getRegisteredDemoDrivers().find((driver) => driver.id === id) ?? null
}

export function updateRegisteredDemoDriverAvailability(id: string, isAvailable: boolean): DemoDriverRecord | null {
  const drivers = getRegisteredDemoDrivers()
  const updated = drivers.map((driver) => driver.id === id ? { ...driver, isAvailable } : driver)
  write(DRIVERS_KEY, updated)
  window.dispatchEvent(new Event('orion-drivers'))
  return updated.find((driver) => driver.id === id) ?? null
}
