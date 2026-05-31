import { api } from './client'

// ── PHYSIOTHERAPIST AUTH ──────────────────────────────────────

export async function googleTokenLogin(accessToken: string) {
    const res = await api.post('/auth/google/token', { accessToken })
    return res.data as {
        user: { id: string; email: string; role: 'PHYSIOTHERAPIST' | 'PATIENT'; isOnboarded: boolean }
        tokens: { accessToken: string; expiresIn: number }
        isNewUser: boolean
    }
}

export async function googleCodeLogin(code: string) {
    const res = await api.post('/auth/google', { code })
    return res.data as {
        user: { id: string; email: string; role: 'PHYSIOTHERAPIST' | 'PATIENT'; isOnboarded: boolean }
        tokens: { accessToken: string; expiresIn: number }
        isNewUser: boolean
    }
}

// ── PATIENT AUTH ──────────────────────────────────────────────

export async function verifyInvite(invitationCode: string) {
    const res = await api.post('/auth/patient/verify-invite', { invitationCode })
    return res.data as {
        valid: boolean
        physioName: string
        practiceName: string | null
    }
}

export async function registerPatient(data: {
    invitationCode: string
    email: string
    password: string
    fullName: string
}) {
    const res = await api.post('/auth/patient/register', data)
    return res.data as {
        user: { id: string; email: string; role: 'PHYSIOTHERAPIST' | 'PATIENT'; isOnboarded: boolean }
        tokens: { accessToken: string; expiresIn: number }
    }
}

export async function loginPatient(email: string, password: string) {
    const res = await api.post('/auth/patient/login', { email, password })
    return res.data as {
        user: { id: string; email: string; role: 'PHYSIOTHERAPIST' | 'PATIENT'; isOnboarded: boolean }
        tokens: { accessToken: string; expiresIn: number }
    }
}

// ── SHARED ────────────────────────────────────────────────────

export async function refreshToken() {
    const res = await api.post('/auth/refresh')
    return res.data as { accessToken: string; expiresIn: number }
}

/**
 * Log out current device. Adds the current access token to the
 * blocklist on the backend so it can't be reused.
 *
 * IMPORTANT: Call this BEFORE clearing local auth state, otherwise
 * the request will go out without an Authorization header and
 * silently fail to block the token.
 */
export async function logout() {
    await api.post('/auth/logout')
}

/**
 * Log out from all devices. Blocks the current token immediately.
 *
 * Limitation (test launch): Only the current device's token is
 * blocked server-side. Other devices will be logged out as their
 * tokens expire (within 24h with current settings). Full server-
 * side enforcement requires a `tokensInvalidBefore` column on
 * the User model — to be added post-launch.
 */
export async function logoutAllDevices() {
    await api.post('/auth/logout-all')
}
