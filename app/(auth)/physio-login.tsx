import React, { useState, useEffect } from 'react'
import {
  View, Text, StyleSheet, Platform,
  TouchableOpacity, ActivityIndicator,
} from 'react-native'
import { router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as WebBrowser from 'expo-web-browser'
import * as Google from 'expo-auth-session/providers/google'
import { makeRedirectUri } from 'expo-auth-session'
import * as SecureStore from 'expo-secure-store'
import Constants, { ExecutionEnvironment } from 'expo-constants'
import { useAuthStore } from '../../src/store/authStore'
import { api } from '../../src/api/client'
import { showAlert } from '../../src/lib/alerts'
import {
  Colors, FontSize, FontWeight,
  Spacing, Radius, Shadow,
} from '../../src/theme'

WebBrowser.maybeCompleteAuthSession()

// ─── Detect runtime environment ───────────────────────────────
// Three runtime environments need different redirect URIs:
//
//   1. WEB browser
//      → makeRedirectUri auto-generates http://localhost:8081
//        (or your deployed domain). Registered on the Web OAuth client.
//
//   2. EXPO GO mobile (development with `npx expo start`)
//      → Uses Expo's auth proxy URI. Expo Go has no custom scheme,
//        so this is the only option. Also registered on the Web client.
//
//   3. NATIVE DEV BUILD or PRODUCTION APK
//      → Has its own custom scheme (`physioos://`). Google authenticates
//        against the Android OAuth client using package name + SHA-1.
//        Uses the reverse-client-ID URL scheme for the redirect.
//
// The previous bug: code was hardcoding the Expo proxy URI for ALL
// mobile, including dev builds. Dev builds use the Android client ID,
// which doesn't accept the proxy URI → redirect_uri_mismatch.
const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient

function getRedirectUri(): string {
  if (Platform.OS === 'web') {
    return makeRedirectUri({ scheme: 'physioos' })
  }

  if (isExpoGo) {
    // Expo Go cannot handle custom schemes — must use Expo's auth proxy.
    // This URI must be registered in the Web OAuth client in Google Console.
    return 'https://auth.expo.io/@jerrycandothis22/physioos'
  }

  // Native dev build or production APK.
  // makeRedirectUri generates: physioos://oauth2redirect
  // This is paired with the Android client ID (package + SHA-1)
  // for native authentication.
  return makeRedirectUri({
    scheme: 'physioos',
    path: 'oauth2redirect',
  })
}

export default function PhysioLoginScreen() {
  const [loading, setLoading] = useState(false)
  const { setAuth } = useAuthStore()

  const redirectUri = getRedirectUri()

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    scopes: ['openid', 'profile', 'email'],
    redirectUri,
  })

  useEffect(() => {
    if (!response) return

    if (response.type === 'success') {
      handleSuccess(response.authentication?.accessToken)
    } else if (response.type === 'error') {
      setLoading(false)
      console.error('OAuth error:', response.error)
      showAlert(
        'Sign in failed',
        response.error?.message ?? 'Google sign-in failed. Please try again.'
      )
    } else if (response.type === 'dismiss' || response.type === 'cancel') {
      setLoading(false)
    }
  }, [response])

  const handleSuccess = async (accessToken?: string | null) => {
    if (!accessToken) {
      setLoading(false)
      showAlert('Sign in failed', 'No access token received. Please try again.')
      return
    }

    try {
      console.log('Calling backend /auth/google/token...')
      console.log('Redirect URI used:', redirectUri)

      const res = await api.post('/auth/google/token', {
        accessToken,
      })

      console.log('Backend response:', res.status)

      const jwtToken = res.data.tokens.accessToken
      const user = res.data.user

      // Direct storage write before setAuth, to avoid race
      // condition with _layout.tsx navigation.
      if (Platform.OS === 'web') {
        try {
          sessionStorage.setItem('accessToken', jwtToken)
          sessionStorage.setItem('userRole', user.role)
          sessionStorage.setItem('userId', user.id)
          console.log('Token stored in sessionStorage')
        } catch (e) {
          console.error('sessionStorage write failed:', e)
        }
      } else {
        await SecureStore.setItemAsync('accessToken', jwtToken)
        await SecureStore.setItemAsync('userRole', user.role)
        await SecureStore.setItemAsync('userId', user.id)
      }

      // Update Zustand state — triggers _layout.tsx navigation
      await setAuth(user, jwtToken)

    } catch (err: any) {
      console.error('Backend auth error:', err?.response?.data || err?.message || err)
      showAlert(
        'Sign in failed',
        err?.response?.data?.message ?? 'Could not complete sign in. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleSignIn = async () => {
    setLoading(true)
    try {
      if (Platform.OS === 'web') {
        await promptAsync({ windowFeatures: { popup: false } })
      } else {
        await promptAsync()
      }
    } catch (err) {
      console.error('promptAsync error:', err)
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>

        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.back}
        >
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.logoMark}>
            <Text style={styles.logoLetter}>P</Text>
          </View>
          <Text style={styles.title}>Physiotherapist Sign In</Text>
          <Text style={styles.subtitle}>
            Sign in with your Google account to access{'\n'}
            your practice dashboard
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.googleBtn,
            (!request || loading) && styles.googleBtnDisabled,
          ]}
          onPress={handleSignIn}
          disabled={!request || loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color={Colors.n700} size="small" />
          ) : (
            <View style={styles.googleIcon}>
              <Text style={styles.googleG}>G</Text>
            </View>
          )}
          <Text style={styles.googleLabel}>
            {loading ? 'Opening Google...' : 'Continue with Google'}
          </Text>
        </TouchableOpacity>

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            ℹ️  Only registered physiotherapists can sign in here.
            Your Google account is used to verify your identity.
            No password is required.
          </Text>
        </View>

        <Text style={styles.footer}>
          By signing in you agree to our Terms of Service{'\n'}
          and Privacy Policy (NDPA 2023 compliant)
        </Text>

      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },
  container: {
    flex: 1,
    paddingHorizontal: Spacing.xxl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.xl,
  },

  back: {},
  backText: {
    color: Colors.p500,
    fontSize: FontSize.base,
    fontWeight: FontWeight.semibold,
  },

  header: { alignItems: 'center', gap: Spacing.md },
  logoMark: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: Colors.p500,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.md,
  },
  logoLetter: {
    color: Colors.white,
    fontSize: 28,
    fontWeight: FontWeight.bold,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    color: Colors.n900,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FontSize.base,
    color: Colors.n500,
    textAlign: 'center',
    lineHeight: 22,
  },

  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: Colors.n200,
    borderRadius: Radius.md,
    padding: Spacing.md,
    ...Shadow.sm,
  },
  googleBtnDisabled: { opacity: 0.6 },
  googleIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: '#4285F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleG: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: FontWeight.bold,
  },
  googleLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.n800,
    flex: 1,
  },

  infoBox: {
    backgroundColor: Colors.p50,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.p200,
    padding: Spacing.lg,
  },
  infoText: {
    fontSize: FontSize.sm,
    color: Colors.p800,
    lineHeight: 20,
  },

  footer: {
    fontSize: FontSize.xs,
    color: Colors.n400,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 'auto',
  },
})
