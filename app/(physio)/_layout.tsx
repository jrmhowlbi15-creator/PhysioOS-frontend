import React from 'react'
import { Platform } from 'react-native'
import { Drawer } from 'expo-router/drawer'
import { Slot } from 'expo-router'
import { Users, Calendar, Bell, CreditCard } from 'lucide-react-native'
import { Colors, FontSize } from '../../src/theme'
import { WebSidebarLayout } from '../../src/components/layout/WebSidebarLayout'

export default function PhysioLayout() {
  // ─── Web: persistent collapsible sidebar ────────────────────
  if (Platform.OS === 'web') {
    return (
      <WebSidebarLayout>
        <Slot />
      </WebSidebarLayout>
    )
  }

  // ─── Mobile (Android/iOS): hidden drawer ────────────────────
  return (
    <Drawer
      screenOptions={{
        headerShown: false,
        drawerActiveTintColor: '#008080',
        drawerInactiveTintColor: Colors.n500,
        drawerStyle: {
          backgroundColor: Colors.white,
          width: 280,
        },
        drawerLabelStyle: {
          fontSize: FontSize.sm,
          fontWeight: '600',
        },
      }}
    >
      <Drawer.Screen
        name="index"
        options={{
          drawerLabel: 'Patients',
          drawerIcon: ({ color, size }) => (
            <Users size={size} color={color} strokeWidth={1.5} />
          ),
        }}
      />
      <Drawer.Screen
        name="calendar"
        options={{
          drawerLabel: 'Calendar',
          drawerIcon: ({ color, size }) => (
            <Calendar size={size} color={color} strokeWidth={1.5} />
          ),
        }}
      />
      <Drawer.Screen
        name="alerts"
        options={{
          drawerLabel: 'Alerts',
          drawerIcon: ({ color, size }) => (
            <Bell size={size} color={color} strokeWidth={1.5} />
          ),
        }}
      />
      <Drawer.Screen
        name="finance"
        options={{
          drawerLabel: 'Finance',
          drawerIcon: ({ color, size }) => (
            <CreditCard size={size} color={color} strokeWidth={1.5} />
          ),
        }}
      />
    </Drawer>
  )
}
