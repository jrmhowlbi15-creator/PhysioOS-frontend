import React from 'react'
import { View, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { ShieldOff } from 'lucide-react-native'
import { Text, Button } from '../../src/components/primitives'
import { Colors, Spacing } from '../../src/theme'
import { useAuthStore } from '../../src/store/authStore'

export default function NotAuthorizedScreen() {
  const { clearAuth } = useAuthStore()
  const router = useRouter()

  const handleSignOut = async () => {
    await clearAuth()
    router.replace('/(auth)')
  }

  return (
    <View style={styles.container}>
      <ShieldOff size={48} color={Colors.danger} />
      
      <Text variant="screenTitle" align="center" style={{ marginTop: Spacing.lg }}>
        Access not allowed
      </Text>
      
      <Text 
        variant="caption" 
        color="secondary" 
        align="center" 
        style={{ marginTop: Spacing.sm, marginBottom: Spacing.xl }}
      >
        You don't have permission to view this screen. Sign out and use the correct account.
      </Text>
      
      <Button 
        label="Sign out" 
        variant="primary" 
        onPress={handleSignOut} 
        fullWidth 
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.n50,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
  },
})
