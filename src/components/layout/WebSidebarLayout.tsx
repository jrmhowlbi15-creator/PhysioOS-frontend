import React, { useState, useEffect, useRef, ReactNode } from 'react'
import {
  View, Text, StyleSheet, Pressable, ScrollView, Platform,
} from 'react-native'
import { usePathname, router } from 'expo-router'
import {
  Users, Calendar, Bell, CreditCard,
  Settings, LogOut, ChevronLeft,
} from 'lucide-react-native'
import { useAuthStore } from '../../store/authStore'
import { Colors, FontSize, FontWeight, Spacing, Radius } from '../../theme'

// ─── CONFIG ────────────────────────────────────────────────
const SIDEBAR_EXPANDED_WIDTH = 240
const SIDEBAR_COLLAPSED_WIDTH = 60
const INACTIVITY_TIMEOUT_MS = 30_000
const NARROW_BREAKPOINT = 768

interface NavItem {
  label: string
  href: string
  icon: typeof Users
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Patients', href: '/(physio)', icon: Users },
  { label: 'Calendar', href: '/(physio)/calendar', icon: Calendar },
  { label: 'Alerts', href: '/(physio)/alerts', icon: Bell },
  { label: 'Finance', href: '/(physio)/finance', icon: CreditCard },
]

const FOOTER_ITEMS: NavItem[] = [
  { label: 'Settings', href: '/(physio)/settings/branding', icon: Settings },
]

interface Props {
  children: ReactNode
}

export function WebSidebarLayout({ children }: Props) {
  const pathname = usePathname()
  const { user, clearAuth } = useAuthStore()

  const [collapsed, setCollapsed] = useState(false)
  const [isHovering, setIsHovering] = useState(false)
  const [manuallyToggled, setManuallyToggled] = useState(false)
  const inactivityTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Auto-collapse after inactivity
  const resetInactivityTimer = () => {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current)
    if (manuallyToggled && !collapsed) return
    inactivityTimer.current = setTimeout(() => {
      if (!isHovering) setCollapsed(true)
    }, INACTIVITY_TIMEOUT_MS)
  }

  useEffect(() => {
    if (Platform.OS !== 'web') return
    const handleActivity = () => resetInactivityTimer()
    window.addEventListener('mousemove', handleActivity)
    window.addEventListener('keydown', handleActivity)
    window.addEventListener('click', handleActivity)
    resetInactivityTimer()
    return () => {
      window.removeEventListener('mousemove', handleActivity)
      window.removeEventListener('keydown', handleActivity)
      window.removeEventListener('click', handleActivity)
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current)
    }
  }, [isHovering, manuallyToggled, collapsed])

  // Responsive
  useEffect(() => {
    if (Platform.OS !== 'web') return
    const checkWidth = () => {
      if (window.innerWidth < NARROW_BREAKPOINT) setCollapsed(true)
    }
    checkWidth()
    window.addEventListener('resize', checkWidth)
    return () => window.removeEventListener('resize', checkWidth)
  }, [])

  const showExpanded = !collapsed || isHovering
  const sidebarWidth = showExpanded ? SIDEBAR_EXPANDED_WIDTH : SIDEBAR_COLLAPSED_WIDTH

  const handleToggle = () => {
    setManuallyToggled(true)
    setCollapsed(prev => !prev)
  }

  const handleNavigate = (href: string) => router.push(href as any)

  const handleLogout = async () => {
    await clearAuth()
    router.replace('/(auth)')
  }

  const isActive = (href: string) => {
    if (href === '/(physio)') return pathname === '/(physio)' || pathname === '/'
    return pathname.startsWith(href)
  }

  return (
    <View style={styles.root}>
      <View
        style={[
          styles.sidebar,
          { width: sidebarWidth },
          Platform.OS === 'web' && webStyles.sidebarTransition,
        ]}
        // @ts-ignore — RN Web supports onMouseEnter/Leave
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
      >
        {/* Header — logo doubles as toggle ──────────────────────
            When collapsed, clicking the P logo expands the sidebar.
            When expanded, the logo is the brand mark and a separate
            chevron (only on hover) collapses it. No leftover menu icon. */}
        <View style={styles.header}>
          <Pressable
            onPress={handleToggle}
            style={styles.logoMark}
            accessibilityLabel={collapsed ? 'Expand sidebar' : 'PhysioData'}
          >
            <Text style={styles.logoLetter}>P</Text>
          </Pressable>

          {showExpanded && (
            <>
              <Text style={styles.logoText} numberOfLines={1}>
                PhysioData
              </Text>
              {isHovering && (
                <Pressable
                  onPress={handleToggle}
                  style={styles.collapseBtn}
                  accessibilityLabel="Collapse sidebar"
                >
                  <ChevronLeft size={16} color={Colors.n400} strokeWidth={2} />
                </Pressable>
              )}
            </>
          )}
        </View>

        {/* Nav items */}
        <ScrollView style={styles.nav} showsVerticalScrollIndicator={false}>
          {NAV_ITEMS.map(item => (
            <NavButton
              key={item.href}
              item={item}
              active={isActive(item.href)}
              collapsed={!showExpanded}
              onPress={() => handleNavigate(item.href)}
            />
          ))}
        </ScrollView>


        {/* Footer */}
        <View style={styles.footer}>
          {FOOTER_ITEMS.map(item => (
            <NavButton
              key={item.href}
              item={item}
              active={isActive(item.href)}
              collapsed={!showExpanded}
              onPress={() => handleNavigate(item.href)}
            />
          ))}

          <View style={styles.profileBlock}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user?.email?.[0]?.toUpperCase() ?? 'P'}
              </Text>
            </View>
            {showExpanded && (
              <View style={styles.profileText}>
                <Text style={styles.profileEmail} numberOfLines={1}>
                  {user?.email ?? 'Physiotherapist'}
                </Text>
                <Text style={styles.profileRole}>Physiotherapist</Text>
              </View>
            )}
          </View>

          <Pressable
            onPress={handleLogout}
            style={({ pressed }) => [
              styles.navItem,
              pressed && styles.navItemPressed,
            ]}
          >
            <LogOut size={18} color={Colors.n400} strokeWidth={1.75} />
            {showExpanded && <Text style={styles.navLabel}>Logout</Text>}
          </Pressable>
        </View>
      </View>

      {/* Main content */}
      <View style={styles.content}>{children}</View>
    </View>
  )
}

function NavButton({
  item, active, collapsed, onPress,
}: {
  item: NavItem
  active: boolean
  collapsed: boolean
  onPress: () => void
}) {
  const Icon = item.icon
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.navItem,
        active && styles.navItemActive,
        pressed && styles.navItemPressed,
      ]}
    >
      <Icon
        size={18}
        color={active ? Colors.white : Colors.n400}
        strokeWidth={active ? 2 : 1.75}
      />
      {!collapsed && (
        <Text
          style={[styles.navLabel, active && styles.navLabelActive]}
          numberOfLines={1}
        >
          {item.label}
        </Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: Colors.n900,
    height: '100%' as any,
  },
  sidebar: {
    backgroundColor: Colors.n900,
    paddingVertical: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.lg,
    minHeight: 56,
  },
  logoMark: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.p500,
    alignItems: 'center',
    justifyContent: 'center',
    // Make it feel clickable on web
    ...(Platform.OS === 'web' ? { cursor: 'pointer' as any } : {}),
  },
  logoLetter: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: FontWeight.bold,
  },
  logoText: {
    flex: 1,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.white,
  },
  collapseBtn: {
    padding: Spacing.xs,
    borderRadius: Radius.sm,
  },
  nav: {
    flex: 1,
    paddingTop: Spacing.md,
    paddingHorizontal: Spacing.sm,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.xs,
    borderRadius: Radius.sm,
  },
  navItemActive: { backgroundColor: Colors.n800 },
  navItemPressed: { backgroundColor: Colors.n800, opacity: 0.7 },
  navLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.n400,
  },
  navLabelActive: {
    color: Colors.white,
    fontWeight: FontWeight.semibold,
  },
  footer: {
    paddingHorizontal: Spacing.sm,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.n800,
    gap: Spacing.xs,
  },
  profileBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    marginVertical: Spacing.xs,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.p500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
  },
  profileText: { flex: 1 },
  profileEmail: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.white,
  },
  profileRole: {
    fontSize: FontSize.xs,
    color: Colors.n400,
  },
  content: {
    flex: 1,
    backgroundColor: Colors.background,
  },
})

const webStyles = {
  sidebarTransition: {
    transition: 'width 200ms ease-in-out',
  } as any,
}
