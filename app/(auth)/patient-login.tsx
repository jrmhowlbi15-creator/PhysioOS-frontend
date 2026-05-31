import React, { useState } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView
} from 'react-native'
import { router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import * as SecureStore from 'expo-secure-store'
import { Button } from '../../src/components/ui/Button'
import { Input } from '../../src/components/ui/Input'
import { Colors, FontSize, FontWeight, Spacing, Radius } from '../../src/theme'
import { useAuthStore } from '../../src/store/authStore'
import { verifyInvite, loginPatient, registerPatient } from '../../src/api/auth'
import { showAlert } from '../../src/lib/alerts'
import { Check } from 'lucide-react-native'

const LoginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})
type LoginForm = z.infer<typeof LoginSchema>

const RegisterSchema = z.object({
  fullName: z.string().min(1, 'Full name is required'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})
type RegisterForm = z.infer<typeof RegisterSchema>

// ─── FIX: Direct token storage helper ─────────────────────────
// Same race-condition fix used in physio-login.tsx. setAuth's
// async storeSet writes can be lost when Zustand's state update
// triggers immediate navigation in _layout.tsx. Writing directly
// to sessionStorage first guarantees the token persists.
async function persistAuthToken(
  user: { id: string; role: string },
  token: string,
) {
  if (Platform.OS === 'web') {
    try {
      sessionStorage.setItem('accessToken', token)
      sessionStorage.setItem('userRole', user.role)
      sessionStorage.setItem('userId', user.id)
    } catch (e) {
      console.error('sessionStorage write failed:', e)
    }
  } else {
    await SecureStore.setItemAsync('accessToken', token)
    await SecureStore.setItemAsync('userRole', user.role)
    await SecureStore.setItemAsync('userId', user.id)
  }
}

export default function PatientLoginScreen() {
  const [isRegistering, setIsRegistering] = useState(false)
  const [loading, setLoading] = useState(false)
  const [inviteCode, setInviteCode] = useState('')
  const [inviteValid, setInviteValid] = useState(false)
  const [physioName, setPhysioName] = useState('')
  const { setAuth } = useAuthStore()

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(LoginSchema),
  })

  const {
    control: registerControl,
    handleSubmit: handleRegisterSubmit,
    formState: { errors: registerErrors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(RegisterSchema),
  })

  const handleVerifyInvite = async () => {
    if (!inviteCode.trim()) return
    try {
      setLoading(true)
      const res = await verifyInvite(inviteCode.trim())
      if (res.valid) {
        setInviteValid(true)
        setPhysioName(res.physioName)
      }
    } catch {
      showAlert('Invalid link', 'This invitation code is not valid. Please check with your physiotherapist.')
    } finally {
      setLoading(false)
    }
  }

  const onLogin = async (data: LoginForm) => {
    try {
      setLoading(true)
      console.log('Patient login attempt:', data.email)

      const res = await loginPatient(data.email, data.password)

      console.log('Patient login response received')

      // Write token DIRECTLY first to prevent race condition
      await persistAuthToken(res.user, res.tokens.accessToken)

      // Then update Zustand state — _layout.tsx will handle navigation
      await setAuth(res.user, res.tokens.accessToken)

    } catch (err: any) {
      console.error('Patient login error:', err?.response?.data || err?.message || err)
      showAlert('Login failed', err?.response?.data?.message || 'Invalid email or password')
    } finally {
      setLoading(false)
    }
  }

  const onRegister = async (data: RegisterForm) => {
    try {
      setLoading(true)
      console.log('Patient registration attempt:', data.email)

      const res = await registerPatient({
        invitationCode: inviteCode.trim(),
        email: data.email,
        password: data.password,
        fullName: data.fullName,
      })

      console.log('Patient registration response received')

      // Write token DIRECTLY first to prevent race condition
      await persistAuthToken(res.user, res.tokens.accessToken)

      // Then update Zustand state — _layout.tsx will handle navigation
      await setAuth(res.user, res.tokens.accessToken)

    } catch (err: any) {
      console.error('Patient registration error:', err?.response?.data || err?.message || err)
      showAlert('Registration failed', err?.response?.data?.message || 'Could not create account')
    } finally {
      setLoading(false)
    }
  }

  const toggleMode = () => {
    setIsRegistering(v => !v)
    setInviteCode('')
    setInviteValid(false)
    setPhysioName('')
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scroll}>

          <TouchableOpacity onPress={() => router.back()} style={styles.back}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>

          <View style={styles.header}>
            <Text style={styles.title}>
              {isRegistering ? 'Create Patient Account' : 'Patient Sign In'}
            </Text>
            <Text style={styles.subtitle}>
              {isRegistering
                ? 'Enter the invitation code from your physiotherapist'
                : 'Welcome back — sign in to your account'}
            </Text>
          </View>

          {isRegistering && !inviteValid && (
            <View style={styles.inviteStep}>
              <Input
                label="Invitation Code"
                value={inviteCode}
                onChangeText={setInviteCode}
                placeholder="Paste your invitation code here"
                autoCapitalize="none"
                hint="Your physiotherapist sent you this code or a link containing it"
              />
              <Button
                label="Verify Invitation"
                onPress={handleVerifyInvite}
                loading={loading}
              />
            </View>
          )}

          {isRegistering && inviteValid && (
            <View style={styles.inviteConfirmed}>
              <View style={styles.physioConfirm}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
                  <Check size={16} color={Colors.success} strokeWidth={2} />
                  <Text style={styles.physioConfirmText}>
                    Invited by {physioName}
                  </Text>
                </View>
              </View>

              <Controller
                control={registerControl}
                name="fullName"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Full Name"
                    placeholder="Your full name"
                    value={value}
                    onChangeText={onChange}
                    error={registerErrors.fullName?.message}
                  />
                )}
              />
              <Controller
                control={registerControl}
                name="email"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Email Address"
                    placeholder="your@email.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                    error={registerErrors.email?.message}
                  />
                )}
              />
              <Controller
                control={registerControl}
                name="password"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Password"
                    placeholder="Minimum 8 characters"
                    secure
                    value={value}
                    onChangeText={onChange}
                    error={registerErrors.password?.message}
                  />
                )}
              />

              <Button
                label="Create My Account"
                onPress={handleRegisterSubmit(onRegister)}
                loading={loading}
                size="lg"
                style={{ marginTop: Spacing.md }}
              />
            </View>
          )}

          {!isRegistering && (
            <View style={styles.loginForm}>
              <Controller
                control={control}
                name="email"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Email Address"
                    placeholder="your@email.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={value}
                    onChangeText={onChange}
                    error={errors.email?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Password"
                    placeholder="Enter your password"
                    secure
                    value={value}
                    onChangeText={onChange}
                    error={errors.password?.message}
                  />
                )}
              />
              <Button
                label="Sign In"
                onPress={handleSubmit(onLogin)}
                loading={loading}
                size="lg"
                style={{ marginTop: Spacing.md }}
              />
            </View>
          )}

          <View style={styles.toggle}>
            <Text style={styles.toggleText}>
              {isRegistering ? 'Already have an account?' : 'First time here?'}
            </Text>
            <TouchableOpacity onPress={toggleMode}>
              <Text style={styles.toggleLink}>
                {isRegistering ? 'Sign In' : 'Create Account'}
              </Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xxl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  back: { marginBottom: Spacing.xxl },
  backText: { color: Colors.p500, fontSize: FontSize.base, fontWeight: FontWeight.semibold },
  header: { marginBottom: Spacing.xxxl },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    color: Colors.n900,
    marginBottom: Spacing.sm,
  },
  subtitle: { fontSize: FontSize.base, color: Colors.n500, lineHeight: 22 },
  inviteStep: { gap: Spacing.md },
  inviteConfirmed: { gap: Spacing.md },
  physioConfirm: {
    backgroundColor: Colors.successBg,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  physioConfirmText: {
    color: Colors.success,
    fontWeight: FontWeight.semibold,
    fontSize: FontSize.sm,
  },
  loginForm: { gap: Spacing.xs },
  toggle: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xxl,
  },
  toggleText: { fontSize: FontSize.sm, color: Colors.n500 },
  toggleLink: { fontSize: FontSize.sm, color: Colors.p500, fontWeight: FontWeight.semibold },
})
