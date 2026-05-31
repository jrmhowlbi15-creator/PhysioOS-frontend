import React from 'react'
import {
  View, Text, StyleSheet, FlatList, Platform,
  TouchableOpacity, TextInput, RefreshControl
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useNavigation } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Sun, Menu } from 'lucide-react-native'
import { api } from '../../src/api/client'
import { Card } from '../../src/components/ui/Card'
import { Badge } from '../../src/components/ui/Badge'
import { Colors, FontSize, FontWeight, Spacing, Radius } from '../../src/theme'
import { useAuthStore } from '../../src/store/authStore'
import { showConfirm } from '../../src/lib/alerts'
import { useState } from 'react'
import { Share2 } from 'lucide-react-native'
import { InvitePatientModal } from '../../src/components/ui/InvitePatientModal'
import { PatientCard, PatientCardData } from '../../src/components/physio/PatientCard'

const getGreeting = () => {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function PhysioDashboard() {
  const [search, setSearch] = React.useState('')
  const { clearAuth } = useAuthStore()
  const [showInviteModal, setShowInviteModal] = useState(false)

  // ─── FIX: Hide hamburger on web ─────────────────────────────
  // On web, navigation lives in the persistent left sidebar
  // (WebSidebarLayout) so the in-header hamburger is redundant.
  // On mobile, this would normally open the Drawer — but the
  // previous code's openMenu() was a no-op since the Drawer
  // was removed in favor of ClinicalDock bottom tabs. Keeping
  // the icon on mobile for now in case the Drawer is re-added.
  const showHamburger = Platform.OS !== 'web'

  const handleLogout = () => {
    showConfirm('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: async () => {
          await clearAuth()
          router.replace('/(auth)/physio-login')
        }
      }
    ])
  }

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['patients', search],
    queryFn: async () => {
      const res = await api.get('/physio/patients', {
        params: { search: search || undefined, limit: 50 },
      })
      return res.data
    },
  })

  const patients: PatientCardData[] = data?.data ?? []

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.lg }}>
          {showHamburger && (
            <TouchableOpacity>
              <Menu size={24} color={Colors.white} strokeWidth={1.5} />
            </TouchableOpacity>
          )}
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Sun size={20} color={Colors.white} strokeWidth={1.5} />
              <Text style={styles.greeting}>{getGreeting()}</Text>
            </View>
            <Text style={styles.subGreeting}>Your patient dashboard</Text>
          </View>
        </View>
        {/* Profile button only on mobile — on web, profile/logout is in the sidebar */}
        {Platform.OS !== 'web' && (
          <TouchableOpacity style={styles.profileBtn} onPress={handleLogout}>
            <Text style={styles.profileInitial}>A</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Search + Invite */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.search}
          placeholder="Search patients..."
          placeholderTextColor={Colors.n400}
          value={search}
          onChangeText={setSearch}
        />
        <TouchableOpacity
          style={styles.inviteBtn}
          onPress={() => setShowInviteModal(true)}
          accessibilityLabel="Invite a patient"
        >
          <Share2 size={16} color={Colors.white} strokeWidth={2} />
          <Text style={styles.inviteBtnText}>Invite patient</Text>
        </TouchableOpacity>
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statNum}>{patients.length}</Text>
          <Text style={styles.statLabel}>Patients</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statNum, { color: Colors.danger }]}>
            {patients.filter(p => p.hasActiveRedFlag).length}
          </Text>
          <Text style={styles.statLabel}>Red flags</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statNum, { color: Colors.warning }]}>
            {patients.filter(p => p.hasUnvalidatedSubjective).length}
          </Text>
          <Text style={styles.statLabel}>Need review</Text>
        </View>
      </View>

      {/* Patient list */}
      <FlatList
        data={patients}
        keyExtractor={p => p.id}
        renderItem={({ item }) => <PatientCard patient={item} />}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={Colors.p500} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            {isLoading ? (
              <Text style={styles.emptyText}>Loading patients...</Text>
            ) : (
              <>
                <Text style={styles.emptyTitle}>No patients yet</Text>
                <Text style={styles.emptyText}>
                  Invite your first patient to get started.{'\n'}
                  They'll complete a pre-assessment before your first session.
                </Text>
                <TouchableOpacity
                  style={styles.emptyInviteBtn}
                  onPress={() => setShowInviteModal(true)}
                >
                  <Share2 size={18} color={Colors.white} strokeWidth={2} />
                  <Text style={styles.emptyInviteBtnText}>Get your invitation link</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        }
      />
      <InvitePatientModal
        visible={showInviteModal}
        onClose={() => setShowInviteModal(false)}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.n900,
  },
  greeting: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.white },
  subGreeting: { fontSize: FontSize.sm, color: Colors.n400, marginTop: 2 },
  profileBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.p600,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInitial: { color: Colors.white, fontWeight: FontWeight.bold, fontSize: FontSize.md },

  searchWrap: {
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.n900,
  },
  search: {
    flex: 1, // Allows search to fill available space fluidly
    backgroundColor: Colors.n800,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    color: Colors.white,
    fontSize: FontSize.base,
  },

  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.n900,
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  statBox: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.white },
  statLabel: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 2 },

  list: { padding: Spacing.lg, gap: Spacing.md },

  card: { padding: Spacing.lg },
  redFlagBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.dangerBg,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  redFlagText: { color: Colors.danger, fontSize: FontSize.xs, fontWeight: FontWeight.bold },
  cardBody: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardLeft: { flexDirection: 'row', gap: Spacing.md, flex: 1 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.p50,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: { color: Colors.p800, fontWeight: FontWeight.bold, fontSize: FontSize.md },
  nameArea: { flex: 1 },
  patientName: { fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.n900 },
  complaint: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 2 },
  unit: {
    fontSize: FontSize.xs,
    color: Colors.p700,
    fontWeight: FontWeight.semibold,
    marginTop: 3,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  cardRight: { gap: Spacing.xs, alignItems: 'flex-end' },

  complianceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  complianceLabel: { fontSize: FontSize.xs, color: Colors.n500, width: 84 },
  complianceBar: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.n100,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  complianceFill: { height: '100%', borderRadius: Radius.full },
  compliancePct: {
    fontSize: FontSize.xs,
    color: Colors.n600,
    fontWeight: FontWeight.semibold,
    width: 32,
    textAlign: 'right',
  },

  empty: { flex: 1, alignItems: 'center', paddingTop: 80 },
  emptyText: {
    color: Colors.n400,
    fontSize: FontSize.base,
    textAlign: 'center',
    lineHeight: 24,
  },

  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    gap: Spacing.md,
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.n900,
  },
  inviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0, // Prevents squishing when sidebar opens
    backgroundColor: Colors.p500,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    borderRadius: Radius.md,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' as any } : {}),
  },
  inviteBtnText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },

  emptyTitle: {
    color: Colors.n800,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  emptyInviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.p500,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Radius.full,
    marginTop: Spacing.xl,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' as any } : {}),
  },
  emptyInviteBtnText: {
    color: Colors.white,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
})
