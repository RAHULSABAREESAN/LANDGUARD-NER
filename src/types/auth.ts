export type AccountStatus =
  | 'ACTIVE'
  | 'PENDING_VERIFICATION'
  | 'PENDING_APPROVAL'
  | 'SUSPENDED'
  | 'LOCKED'
  | 'DISABLED'

export type UserRole = 'driver' | 'owner' | 'government'

export interface AuthUserProfile {
  id: string
  full_name?: string
  email?: string
  account_status?: AccountStatus
  mfa_required?: boolean
  last_login?: string | null
  failed_login_count?: number
  locked_until?: string | null
  role?: UserRole
  approval_status?: 'pending' | 'approved' | 'rejected' | 'suspended'
}

export interface AuthResponse {
  success: boolean
  code?: string
  message: string
  redirect?: string
  needsMfa?: boolean
}

export interface AuthContextType {
  user: AuthUserProfile | null
  session: any | null
  loading: boolean
  pendingMfa: { email: string; session: any | null } | null
  signIn: (identifier: string, password: string, rememberMe?: boolean, role?: UserRole) => Promise<void>
  signOut: () => Promise<void>
  verifyMfa: (code: string) => Promise<void>
  resetPasswordRequest: (email: string) => Promise<void>
  updatePassword: (password: string) => Promise<void>
}
