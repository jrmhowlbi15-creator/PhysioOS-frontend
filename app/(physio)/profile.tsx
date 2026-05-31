import React from 'react'
import { Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { ScreenContainer, HeaderTitle } from '../../src/components/layout'
import { Button } from '../../src/components/primitives'
import { useAuthStore } from '../../src/store/authStore'
import { logout as apiLogout, logoutAllDevices as apiLogoutAll } from '../../src/api/auth'
import { useBottomSheet, ConfirmSheet } from '../../src/components/feedback'

export default function PhysioProfileScreen() {
  const { clearAuth } = useAuthStore()
  const router = useRouter()
  const { showSheet } = useBottomSheet()

  const handleLogout = () => {
    showSheet(
      <ConfirmSheet
        title="Log out"
        message="Are you sure you want to log out?"
        confirmLabel="Log out"
        destructive
        onConfirm={async () => {
          try {
            await apiLogout()
          } catch (err) {
            console.warn('Logout API failed:', err)
          }
          await clearAuth()
          router.replace('/(auth)/physio-login')
        }}
      />
    )
  }

  return (
    <ScreenContainer topBackground="navy">
      <HeaderTitle title="Profile" subtitle="Settings and account" />
      <View style={{ padding: 20 }}>
        <Text style={{ marginBottom: 20 }}>Profile placeholder</Text>
        <Button label="Log out" variant="secondary" onPress={handleLogout} />
      </View>
    </ScreenContainer>
  )
}
