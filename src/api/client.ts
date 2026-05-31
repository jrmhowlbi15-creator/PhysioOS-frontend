import axios, { AxiosError } from 'axios'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

// ─── FIX: Removed dead Replit fallback URL ────────────────────
// The old fallback 'https://your-replit-url.replit.dev/v1' was a
// placeholder that would silently swallow all API calls if
// EXPO_PUBLIC_API_URL wasn't set. Now it throws immediately on
// startup so you catch misconfig early.
//
// Set EXPO_PUBLIC_API_URL in your .env file:
//   EXPO_PUBLIC_API_URL=https://api.physiodata.com.ng/v1
//
// For local development against the EC2 backend:
//   EXPO_PUBLIC_API_URL=https://api.physiodata.com.ng/v1
//
// For local backend testing:
//   EXPO_PUBLIC_API_URL=http://localhost:3000/v1

const BASE_URL = process.env.EXPO_PUBLIC_API_URL

if (!BASE_URL) {
  throw new Error(
    'EXPO_PUBLIC_API_URL is not set. Add it to your .env file.\n' +
    'Example: EXPO_PUBLIC_API_URL=https://api.physiodata.com.ng/v1'
  )
}

export const api = axios.create({
  baseURL:        BASE_URL,
  timeout:        15000,
  headers:        { 'Content-Type': 'application/json' },
  // withCredentials is needed for cookie-based refresh tokens
  // but only works when the backend CORS config allows it
  withCredentials: true,
})

// Attach JWT access token to every request
api.interceptors.request.use(async config => {
  // SecureStore is not available on web — use a fallback
  let token: string | null = null
  if (Platform.OS === 'web') {
    // On web, fall back to sessionStorage (not ideal for production
    // but sufficient for test launch)
    try {
      token = sessionStorage.getItem('accessToken')
    } catch {
      // sessionStorage unavailable
    }
  } else {
    token = await SecureStore.getItemAsync('accessToken')
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Auto-refresh token on 401
api.interceptors.response.use(
  response => response,
  async (error: AxiosError) => {
    const original = error.config as any
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      try {
        const res = await axios.post(`${BASE_URL}/auth/refresh`, {}, {
          withCredentials: true,
        })
        const newToken = res.data.accessToken

        if (Platform.OS === 'web') {
          try {
            sessionStorage.setItem('accessToken', newToken)
          } catch {
            // sessionStorage unavailable
          }
        } else {
          await SecureStore.setItemAsync('accessToken', newToken)
        }

        original.headers.Authorization = `Bearer ${newToken}`
        return api(original)
      } catch {
        // Refresh failed — clear tokens and redirect to login
        if (Platform.OS === 'web') {
          try {
            sessionStorage.removeItem('accessToken')
            sessionStorage.removeItem('userRole')
          } catch {
            // sessionStorage unavailable
          }
        } else {
          await SecureStore.deleteItemAsync('accessToken')
          await SecureStore.deleteItemAsync('userRole')
        }
      }
    }
    return Promise.reject(error)
  }
)
