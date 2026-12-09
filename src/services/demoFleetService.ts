export type DemoDriver = {
  id: string
  name: string
  email: string
  phone: string
  passwordHash: string
  status: 'PENDING' | 'APPROVED' | 'SUSPENDED'
  isAvailable?: boolean
  createdAt: string
}

export type DemoVehicle = { registration: string; type: string; location: [number, number] }
export type DemoLiveLocation = { vehicleId: string; driverId: string; latitude: number; longitude: number; accuracy?: number; updatedAt: string }

const DRIVERS_KEY = 'orion_org_drivers'
const VEHICLES_KEY = 'orion_org_vehicles'
const LOCATIONS_KEY = 'orion_demo_live_locations'

function read<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch { return fallback }
}

function emit(name: string) { window.dispatchEvent(new Event(name)) }

async function hash(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function getDemoDrivers(): DemoDriver[] { return read<DemoDriver[]>(DRIVERS_KEY, []) }
export function getDemoDriver(id: string): DemoDriver | null { return getDemoDrivers().find((driver) => driver.id === id) ?? null }
export function getDemoVehicles(): DemoVehicle[] { return read<DemoVehicle[]>(VEHICLES_KEY, []) }
export function getLiveLocations(): DemoLiveLocation[] { return read<DemoLiveLocation[]>(LOCATIONS_KEY, []) }

export async function createDemoDriver(input: { name: string; email: string; phone: string; password: string }): Promise<DemoDriver> {
  const email = input.email.trim().toLowerCase()
  if (getDemoDrivers().some((driver) => driver.email.toLowerCase() === email)) throw new Error('A driver with this email already exists.')
  const driver: DemoDriver = { id: `DRV-${Date.now().toString().slice(-6)}`, name: input.name.trim(), email, phone: input.phone.trim(), passwordHash: await hash(input.password), status: 'PENDING', isAvailable: true, createdAt: new Date().toISOString() }
  localStorage.setItem(DRIVERS_KEY, JSON.stringify([...getDemoDrivers(), driver]))
  emit('orion-drivers')
  return driver
}

export function updateDemoDriverStatus(id: string, status: DemoDriver['status']) {
  localStorage.setItem(DRIVERS_KEY, JSON.stringify(getDemoDrivers().map((driver) => driver.id === id ? { ...driver, status } : driver)))
  emit('orion-drivers')
}

export function setDemoDriverAvailability(id: string, isAvailable: boolean) {
  localStorage.setItem(DRIVERS_KEY, JSON.stringify(getDemoDrivers().map((driver) => driver.id === id ? { ...driver, isAvailable } : driver)))
  emit('orion-drivers')
}

export async function authenticateApprovedDemoDriver(email: string, password: string): Promise<DemoDriver | null> {
  const candidate = getDemoDrivers().find((driver) => driver.email.toLowerCase() === email.trim().toLowerCase())
  if (!candidate || candidate.status !== 'APPROVED') return null
  return candidate.passwordHash === await hash(password) ? candidate : null
}

export function assignmentForDriver(driverId: string): { operationId: string; driverId: string; vehicleId: string; status: string } | null {
  const assignment = read<{ operationId: string; driverId: string; vehicleId: string; status: string } | null>('orion_demo_assignment', null)
  return assignment?.driverId === driverId ? assignment : null
}

export function updateLiveLocation(input: DemoLiveLocation) {
  const current = getLiveLocations().filter((location) => location.vehicleId !== input.vehicleId)
  localStorage.setItem(LOCATIONS_KEY, JSON.stringify([...current, input]))
  emit('orion-live-location')
}
