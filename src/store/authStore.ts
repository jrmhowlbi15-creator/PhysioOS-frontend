import { create } from 'zustand'
import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'

// ─── Platform-aware storage helpers ───────────────────────────
// expo-secure-store does not work on web — it silently fails.
// On web we fall back to sessionStorage for the test launch.
// For production web, consider httpOnly cookies or a proper
// web auth library.

async function storeSet(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try { sessionStorage.setItem(key, value) } catch { /* noop */ }
  } else {
    await SecureStore.setItemAsync(key, value)
  }
}

async function storeGet(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try { return sessionStorage.getItem(key) } catch { return null }
  }
  return SecureStore.getItemAsync(key)
}

async function storeDelete(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    try { sessionStorage.removeItem(key) } catch { /* noop */ }
  } else {
    await SecureStore.deleteItemAsync(key)
  }
}

import { User } from '../types/user'

interface AuthState {
  user: User | null
  accessToken: string | null
  isLoading: boolean
  setAuth: (user: User, token: string) => Promise<void>
  clearAuth: () => Promise<void>
  loadFromStore: () => Promise<void>
}

// ─── STORE ────────────────────────────────────────────────────

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isLoading: true,

  setAuth: async (user, token) => {
    await storeSet('accessToken', token)
    await storeSet('userRole', user.role)
    await storeSet('userId', user.id)
    set({ user, accessToken: token })
  },

  clearAuth: async () => {
    await storeDelete('accessToken')
    await storeDelete('userRole')
    await storeDelete('userId')
    set({ user: null, accessToken: null })
  },

  loadFromStore: async () => {
    try {
      const token = await storeGet('accessToken')
      const role = await storeGet('userRole')
      const id = await storeGet('userId')
      if (token && role && id) {
        set({
          accessToken: token,
          user: { id, role: role as any, email: '', isOnboarded: true },
          isLoading: false,
        })
      } else {
        set({ isLoading: false })
      }
    } catch {
      set({ isLoading: false })
    }
  },
}))