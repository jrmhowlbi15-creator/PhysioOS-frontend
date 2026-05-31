import React, { useEffect } from 'react'
import { useRouter } from 'expo-router'
import { useAuthStore } from '../store/authStore'
import { Role } from '../types/user'

interface RoleGuardProps {
  children: React.ReactNode
  expectedRole: Role
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ children, expectedRole }) => {
  const { user, clearAuth } = useAuthStore()
  const router = useRouter()

  useEffect(() => {
    if (user && user.role !== expectedRole) {
      if (__DEV__) {
        console.error(
          `[SECURITY] Role mismatch: ${user.role} tried to access ${expectedRole} screen.`
        )
      }
      
      // Force sign out because this is a strict security boundary violation
      clearAuth().then(() => {
        router.replace('/(auth)')
      })
    }
  }, [user, expectedRole, clearAuth, router])

  if (!user) return null

  if (user.role !== expectedRole) {
    // We defer to the useEffect to sign out, but in the meantime we
    // ensure we don't render the protected children. Instead, we redirect
    // to the NotAuthorized screen.
    router.replace('/(auth)/not-authorized')
    return null
  }

  return <>{children}</>
}
