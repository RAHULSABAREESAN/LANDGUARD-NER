export type UserRole = 'driver' | 'owner' | 'government'
export type Severity = 'low' | 'moderate' | 'high' | 'critical'
export type AccessibilityStatus = 'open' | 'partially_accessible' | 'high_risk' | 'blocked' | 'unknown'

export interface RouteEvaluation { routeId: string; distanceKm: number; estimatedMinutes: number; riskScore: number; weatherRisk: number; disasterRisk: number; roadRisk: number; accessibilityScore: number; recommended: boolean; reasons: string[] }
export interface DisasterEvent { id: string; type: string; latitude: number; longitude: number; severity: Severity; district: string; description: string; createdAt: string; status: string }
