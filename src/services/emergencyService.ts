import { supabase } from '../lib/supabase'

export type ObstacleSubmission = {
  driverId: string
  operationId?: string
  type: string
  severity: string
  description: string
  requiredResponse: string
  latitude: number
  longitude: number
  gpsAccuracy?: number
  emergencyEscalation: boolean
  files: File[]
}

const MAX_FILE_SIZE = 25 * 1024 * 1024
const allowedTypes = ['image/', 'video/']

export async function submitObstacleWithAlerts(input: ObstacleSubmission): Promise<{ id: string; demo: boolean }> {
  if (!input.files.every((file) => allowedTypes.some((prefix) => file.type.startsWith(prefix)) && file.size <= MAX_FILE_SIZE)) {
    throw new Error('Photos and videos must be under 25 MB and use a supported file type.')
  }

  if (!supabase) {
    const id = `ORB-DEMO-${Date.now()}`
    const assignment = localStorage.getItem('orion_demo_assignment')
    const operationId = input.operationId ?? (assignment ? JSON.parse(assignment).operationId : null)
    const firstPhoto = input.files.find((file) => file.type.startsWith('image/'))
    const photoPreview = firstPhoto ? await asDataUrl(firstPhoto) : undefined
    localStorage.setItem('orion_demo_obstacle', JSON.stringify({ ...input, files: input.files.map((file) => ({ name: file.name, type: file.type, size: file.size })), photoPreview, operationId, id, reportedAt: new Date().toISOString() }))
    localStorage.setItem('orion_demo_notifications', JSON.stringify([{ id, title: input.emergencyEscalation ? 'Emergency obstacle alert' : 'New route obstacle', severity: input.emergencyEscalation ? 'critical' : input.severity, operationId, createdAt: new Date().toISOString() }]))
    window.dispatchEvent(new Event('orion-obstacle'))
    return { id, demo: true }
  }

  let operationId = input.operationId
  if (!operationId) {
    const { data, error } = await supabase.from('transport_operations').select('id').eq('driver_id', input.driverId).in('status', ['ASSIGNED', 'STARTED', 'IN_TRANSIT', 'DELAYED', 'BLOCKED']).order('updated_at', { ascending: false }).limit(1).maybeSingle()
    if (error) throw error
    operationId = data?.id
  }
  if (!operationId) throw new Error('No active assigned transport was found for this obstacle report.')

  const { data: obstacle, error } = await supabase.from('obstacle_reports').insert({
    driver_id: input.driverId,
    operation_id: operationId,
    type: input.type,
    severity: input.emergencyEscalation ? 'critical' : input.severity,
    description: input.description,
    required_response: input.requiredResponse,
    latitude: input.latitude,
    longitude: input.longitude,
    gps_accuracy: input.gpsAccuracy ?? null,
    emergency_escalation: input.emergencyEscalation,
    reported_at: new Date().toISOString(),
  }).select('id').single()
  if (error || !obstacle) throw error ?? new Error('Obstacle insert failed')

  const mediaRows: { obstacle_id: string; media_type: string; storage_path: string }[] = []
  for (const file of input.files) {
    const path = `${input.driverId}/${obstacle.id}/${crypto.randomUUID()}-${file.name}`
    const upload = await supabase.storage.from('obstacle-media').upload(path, file, { upsert: false })
    if (upload.error) throw upload.error
    mediaRows.push({ obstacle_id: obstacle.id, media_type: file.type.startsWith('video/') ? 'VIDEO' : 'IMAGE', storage_path: path })
  }
  if (mediaRows.length) {
    const { error: mediaError } = await supabase.from('obstacle_media').insert(mediaRows)
    if (mediaError) throw mediaError
  }

  const stations = await Promise.all([
    supabase.rpc('nearest_emergency_station', { obstacle_latitude: input.latitude, obstacle_longitude: input.longitude, requested_type: 'POLICE' }),
    supabase.rpc('nearest_emergency_station', { obstacle_latitude: input.latitude, obstacle_longitude: input.longitude, requested_type: 'FIRE' }),
  ])
  const police = stations[0].data?.[0]
  const fire = stations[1].data?.[0]
  await supabase.from('emergency_alerts').insert({ obstacle_id: obstacle.id, police_station_id: police?.station_id ?? null, fire_station_id: fire?.station_id ?? null, government_notified_at: new Date().toISOString(), police_notified_at: police ? new Date().toISOString() : null, fire_notified_at: fire ? new Date().toISOString() : null, status: input.emergencyEscalation ? 'priority_created' : 'created' })

  return { id: obstacle.id, demo: false }
}

function asDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onerror = () => reject(new Error('Unable to read uploaded photo preview.')); reader.onload = () => resolve(String(reader.result)); reader.readAsDataURL(file) })
}
