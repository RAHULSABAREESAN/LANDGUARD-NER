import { useContext } from 'react'
import type { AuthContextType } from '../types/auth'
import { AuthContext } from './authContextValue'

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
