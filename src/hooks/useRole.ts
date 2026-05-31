import { useAuthStore } from '../store/authStore'
import { Role, PatientUser, PhysioUser } from '../types/user'

export function useRole(): Role | null {
  return useAuthStore((s) => s.user?.role ?? null)
}

export function usePatientUser(): PatientUser | null {
  const user = useAuthStore((s) => s.user)
  if (user?.role !== 'PATIENT') return null
  return user as PatientUser
}

export function usePhysioUser(): PhysioUser | null {
  const user = useAuthStore((s) => s.user)
  if (user?.role !== 'PHYSIOTHERAPIST') return null
  return user as PhysioUser
}
