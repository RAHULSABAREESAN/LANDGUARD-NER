import * as XLSX from 'xlsx'
import { supabase } from '../lib/supabase'

type ExportRow = Record<string, string | number | boolean | null>

function demoRows(): { operations: ExportRow[]; obstacles: ExportRow[] } {
  const operation = localStorage.getItem('orion_demo_operation')
  const obstacle = localStorage.getItem('orion_demo_obstacle')
  const operations = operation ? [JSON.parse(operation) as Record<string, unknown>].map((item) => ({
    ID: String(item.id ?? ''), Name: String(item.name ?? ''), Origin: String(item.sourceName ?? ''), Destination: String(item.destinationName ?? ''),
    'Cargo type': String(item.cargoType ?? ''), Priority: String(item.priority ?? ''), Status: 'CREATED', 'Created at': String(item.createdAt ?? ''),
  })) : []
  const obstacles = obstacle ? [JSON.parse(obstacle) as Record<string, unknown>].map((item) => ({
    ID: String(item.id ?? ''), Type: String(item.type ?? ''), Severity: String(item.severity ?? ''), Description: String(item.description ?? ''),
    Latitude: Number(item.latitude ?? 0), Longitude: Number(item.longitude ?? 0), Status: 'reported', 'Reported at': String(item.reportedAt ?? ''),
  })) : []
  return { operations, obstacles }
}

export async function downloadAdminWorkbook() {
  let operations: ExportRow[]
  let obstacles: ExportRow[]
  if (supabase) {
    const [{ data: operationData, error: operationError }, { data: obstacleData, error: obstacleError }] = await Promise.all([
      supabase.from('transport_operations').select('id,name,source_name,destination_name,cargo_type,priority,status,scheduled_start,expected_arrival,created_at').order('created_at', { ascending: false }),
      supabase.from('obstacle_reports').select('id,type,severity,description,latitude,longitude,status,required_response,emergency_escalation,reported_at,created_at').order('created_at', { ascending: false }),
    ])
    if (operationError) throw operationError
    if (obstacleError) throw obstacleError
    operations = (operationData ?? []).map((item) => ({ ID: item.id, Name: item.name, Origin: item.source_name, Destination: item.destination_name, 'Cargo type': item.cargo_type, Priority: item.priority, Status: item.status, 'Scheduled start': item.scheduled_start, 'Expected arrival': item.expected_arrival, 'Created at': item.created_at }))
    obstacles = (obstacleData ?? []).map((item) => ({ ID: item.id, Type: item.type, Severity: item.severity, Description: item.description, Latitude: item.latitude, Longitude: item.longitude, Status: item.status, 'Required response': item.required_response, Emergency: item.emergency_escalation, 'Reported at': item.reported_at, 'Created at': item.created_at }))
  } else ({ operations, obstacles } = demoRows())

  const workbook = XLSX.utils.book_new()
  const summary = XLSX.utils.aoa_to_sheet([['ORION administrative data export'], ['Generated at', new Date().toISOString()], ['Transport operations', operations.length], ['Obstacle reports', obstacles.length]])
  const operationSheet = XLSX.utils.json_to_sheet(operations.length ? operations : [{ Notice: 'No transport operations available.' }])
  const obstacleSheet = XLSX.utils.json_to_sheet(obstacles.length ? obstacles : [{ Notice: 'No obstacle reports available.' }])
  summary['!cols'] = [{ wch: 28 }, { wch: 30 }]
  operationSheet['!cols'] = [{ wch: 38 }, { wch: 25 }, { wch: 22 }, { wch: 22 }, { wch: 22 }, { wch: 14 }, { wch: 14 }, { wch: 24 }, { wch: 24 }, { wch: 24 }]
  obstacleSheet['!cols'] = [{ wch: 38 }, { wch: 18 }, { wch: 14 }, { wch: 42 }, { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 24 }, { wch: 14 }, { wch: 24 }, { wch: 24 }]
  XLSX.utils.book_append_sheet(workbook, summary, 'Summary')
  XLSX.utils.book_append_sheet(workbook, operationSheet, 'Transport Operations')
  XLSX.utils.book_append_sheet(workbook, obstacleSheet, 'Obstacle Reports')
  XLSX.writeFile(workbook, `orion-admin-export-${new Date().toISOString().slice(0, 10)}.xlsx`, { compression: true })
  return { operations: operations.length, obstacles: obstacles.length }
}
