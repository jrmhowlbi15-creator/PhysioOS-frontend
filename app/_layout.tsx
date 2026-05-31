import { useEffect } from 'react'
import { Platform, AppState, AppStateStatus, View, ActivityIndicator } from 'react-native'
import { Stack, router } from 'expo-router'
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useAuthStore } from '../src/store/authStore'
import { useFontsLoaded } from '../src/hooks/useFontsLoaded'
import { Colors } from '../src/theme'
import { BottomSheetProvider } from '../src/components/feedback'

function onAppStateChange(status: AppStateStatus) {
  if (Platform.OS !== 'web') {
    focusManager.setFocused(status === 'active')
  }
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: true,
    },
  },
})

export default function RootLayout() {
  const { user, isLoading, loadFromStore } = useAuthStore()
  const { loaded: fontsLoaded } = useFontsLoaded()

  useEffect(() => {
    const subscription = AppState.addEventListener('change', onAppStateChange)
    return () => subscription.remove()
  }, [])

  useEffect(() => {
    loadFromStore()
  }, [])

  // ─── Centralized navigation with onboarding check ─────────
  // Both physiotherapists AND patients have onboarding flows.
  // This is the single source of truth for post-auth routing —
  // do not duplicate this logic in login screens.
  useEffect(() => {
    if (isLoading || !fontsLoaded) return

    if (!user) {
      router.replace('/(auth)')
      return
    }

    if (user.role === 'PHYSIOTHERAPIST') {
      if (!user.isOnboarded) {
        router.replace('/(physio)/onboarding')
      } else {
        router.replace('/(physio)')
      }
      return
    }

    if (user.role === 'PATIENT') {
      if (!user.isOnboarded) {
        router.replace('/(patient)/onboarding')
      } else {
        router.replace('/(patient)')
      }
      return
    }
  }, [user, isLoading, fontsLoaded])

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.n900, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={Colors.p500} size="large" />
      </View>
    )
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <BottomSheetProvider>
            <Stack screenOptions={{ headerShown: false }} />
          </BottomSheetProvider>
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </QueryClientProvider>
  )
}
