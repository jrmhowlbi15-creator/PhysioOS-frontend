import React from 'react'
import { Tabs } from 'expo-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Home, Dumbbell, MessageCircle, Activity, User } from 'lucide-react-native'
import { RoleGuard } from '../../src/navigation/guards'
import { ClinicalDock, TabBarIcon } from '../../src/components/navigation'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
    },
  },
})

export default function PatientLayout() {
  return (
    <RoleGuard expectedRole="PATIENT">
      <QueryClientProvider client={queryClient}>
        <Tabs
          tabBar={(props) => <ClinicalDock {...props} />}
          screenOptions={{ headerShown: false }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: 'Home',
              tabBarIcon: ({ color }) => <TabBarIcon icon={Home} color={color} />,
            }}
          />
          <Tabs.Screen
            name="exercises"
            options={{
              title: 'Exercises',
              tabBarIcon: ({ color }) => <TabBarIcon icon={Dumbbell} color={color} />,
            }}
          />
          <Tabs.Screen
            name="messages"
            options={{
              title: 'Messages',
              tabBarIcon: ({ color }) => <TabBarIcon icon={MessageCircle} color={color} />,
            }}
          />
          <Tabs.Screen
            name="progress"
            options={{
              title: 'Progress',
              tabBarIcon: ({ color }) => <TabBarIcon icon={Activity} color={color} />,
            }}
          />
          <Tabs.Screen
            name="profile"
            options={{
              title: 'Profile',
              tabBarIcon: ({ color }) => <TabBarIcon icon={User} color={color} />,
            }}
          />

          {/* Hidden screens — accessible via navigation but not via tab bar */}
          <Tabs.Screen name="appointments" options={{ href: null }} />
          <Tabs.Screen name="documents" options={{ href: null }} />
          <Tabs.Screen name="invoices" options={{ href: null }} />
          <Tabs.Screen name="assessment" options={{ href: null }} />
          <Tabs.Screen name="onboarding" options={{ href: null }} />
          <Tabs.Screen name="personal-info" options={{ href: null }} />
          <Tabs.Screen name="app-settings" options={{ href: null }} />
        </Tabs>
      </QueryClientProvider>
    </RoleGuard>
  )
}
