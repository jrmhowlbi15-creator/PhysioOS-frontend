import React from 'react'
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { ClipboardList, Dumbbell, Calendar, FileText, CreditCard, Clock } from 'lucide-react-native'

import { useQuery } from '@tanstack/react-query'
import { Card } from '../../src/components/ui/Card'
import { Badge } from '../../src/components/ui/Badge'
import { Button } from '../../src/components/ui/Button'
import {
  Colors, FontSize, FontWeight,
  Spacing, Radius, Shadow,
} from '../../src/theme'
import { api } from '../../src/api/client'
import { useAuthStore } from '../../src/store/authStore'

export default function PatientHome() {
  const { user } = useAuthStore()

  const { data: profile } = useQuery({
    queryKey: ['patient-profile'],
    queryFn: async () => (await api.get('/patient/profile')).data,
  })

  const { data: program } = useQuery({
    queryKey: ['active-program'],
    queryFn: async () => (await api.get('/patient/home-programs/active')).data,
  })

  const { data: pendingProms } = useQuery({
    queryKey: ['pending-proms'],
    queryFn: async () => (await api.get('/patient/proms/pending')).data,
  })

  const { data: appointments } = useQuery({
    queryKey: ['patient-appointments'],
    queryFn: async () => (await api.get('/patient/appointments', {
      params: { status: 'CONFIRMED' },
    })).data,
  })

  const nextAppt = appointments?.[0]
  const pendingCount = pendingProms?.length ?? 0

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>
              {greeting()}, {profile?.fullName?.split(' ')[0] ?? 'there'}
            </Text>
            <Text style={styles.physioName}>
              {profile?.physiotherapist?.fullName
                ? `Under care of ${profile.physiotherapist.fullName}`
                : 'PhysioOS Patient'}
            </Text>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {profile?.fullName?.split(' ').map((n: string) => n[0]).join('').slice(0, 2) ?? '?'}
            </Text>
          </View>
        </View>

        {/* Pending PROMs alert */}
        {pendingCount > 0 && (
          <TouchableOpacity
            style={styles.promAlert}
            onPress={() => router.push('/(patient)/proms' as any)}
            activeOpacity={0.9}
          >
            <View style={styles.promAlertIcon}>
              <ClipboardList size={24} color={Colors.white} strokeWidth={1.5} />
            </View>
            <View style={styles.promAlertText}>
              <Text style={styles.promAlertTitle}>
                {pendingCount} questionnaire{pendingCount > 1 ? 's' : ''} waiting
              </Text>
              <Text style={styles.promAlertSub}>
                Your physiotherapist has sent you {pendingCount > 1 ? 'forms' : 'a form'} to fill
              </Text>
            </View>
            <Text style={styles.promAlertArrow}>→</Text>
          </TouchableOpacity>
        )}

        {/* Next appointment */}
        {nextAppt && (
          <Card style={styles.apptCard}>
            <View style={styles.apptHeader}>
              <Text style={styles.apptLabel}>Next appointment</Text>
              <Badge label="Confirmed" variant="success" />
            </View>
            <Text style={styles.apptDate}>
              {new Date(nextAppt.confirmedDatetime).toLocaleDateString('en-NG', {
                weekday: 'long', day: 'numeric', month: 'long',
              })}
            </Text>
            <Text style={styles.apptTime}>
              {new Date(nextAppt.confirmedDatetime).toLocaleTimeString('en-NG', {
                hour: '2-digit', minute: '2-digit',
              })}
            </Text>
            {nextAppt.sessionFee && (
              <Text style={styles.apptFee}>
                Fee: ₦{Number(nextAppt.sessionFee).toLocaleString()}
              </Text>
            )}
          </Card>
        )}

        {/* Home program */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Today's exercises</Text>
            <TouchableOpacity onPress={() => router.push('/(patient)/exercises')}>
              <Text style={styles.seeAll}>See all →</Text>
            </TouchableOpacity>
          </View>

          {program ? (
            <View style={styles.exerciseList}>
              {program.exercises?.slice(0, 3).map((ex: any, i: number) => (
                <Card key={ex.id} style={styles.exerciseCard}>
                  <View style={styles.exerciseRow}>
                    <View style={styles.exerciseNum}>
                      <Text style={styles.exerciseNumText}>{i + 1}</Text>
                    </View>
                    <View style={styles.exerciseInfo}>
                      <Text style={styles.exerciseName}>
                        {ex.customName ?? ex.exerciseLibrary?.name}
                      </Text>
                      {(ex.sets || ex.reps) && (
                        <Text style={styles.exerciseMeta}>
                          {ex.sets && `${ex.sets} sets`}
                          {ex.sets && ex.reps && ' × '}
                          {ex.reps && `${ex.reps} reps`}
                          {ex.holdSeconds && ` · hold ${ex.holdSeconds}s`}
                        </Text>
                      )}
                      {ex.habitInstruction && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
                          <Clock size={12} color={Colors.p700} strokeWidth={1.5} />
                          <Text style={[styles.exerciseHabit, { marginTop: 0, marginLeft: 4 }]}>{ex.habitInstruction}</Text>
                        </View>
                      )}
                    </View>
                    <TouchableOpacity
                      style={styles.startBtn}
                      onPress={() => router.push(`/(patient)/exercises/${ex.id}` as any)}
                    >
                      <Text style={styles.startBtnText}>Start</Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              ))}
            </View>
          ) : (
            <Card style={styles.noProgram}>
              <Dumbbell size={40} color={Colors.n400} strokeWidth={1.5} />
              <Text style={styles.noProgramText}>
                No exercises assigned yet.{'\n'}
                Your physiotherapist will prescribe a home program after your first assessment.
              </Text>
            </Card>
          )}
        </View>

        {!program && nextAppt?.isFirstAppointment && (
          <TouchableOpacity
            style={styles.assessmentBanner}
            onPress={() => router.push({
              pathname: '/(patient)/assessment' as any,
              params: { appointmentId: nextAppt.id },
            })}
            activeOpacity={0.9}
          >
            <ClipboardList size={24} color={Colors.p500} strokeWidth={1.5} />
            <View style={styles.assessmentText}>
              <Text style={styles.assessmentTitle}>Complete your pre-assessment</Text>
              <Text style={styles.assessmentSub}>
                Your physiotherapist needs this before your first appointment
              </Text>
            </View>
            <Text style={styles.assessmentArrow}>→</Text>
          </TouchableOpacity>
        )}

        {/* Quick actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick actions</Text>
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/(patient)/appointments')}
            >
              <View style={styles.quickActionIconWrap}>
                <Calendar size={28} color="#008080" strokeWidth={1.5} />
              </View>
              <Text style={styles.quickActionText}>Book appointment</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/(patient)/documents')}
            >
              <View style={styles.quickActionIconWrap}>
                <FileText size={28} color="#008080" strokeWidth={1.5} />
              </View>
              <Text style={styles.quickActionText}>My documents</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/(patient)/proms' as any)}
            >
              <View style={styles.quickActionIconWrap}>
                <ClipboardList size={28} color="#008080" strokeWidth={1.5} />
              </View>
              <Text style={styles.quickActionText}>Questionnaires</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/(patient)/invoices' as any)}
            >
              <View style={styles.quickActionIconWrap}>
                <CreditCard size={28} color="#008080" strokeWidth={1.5} />
              </View>
              <Text style={styles.quickActionText}>My invoices</Text>
            </TouchableOpacity>
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1, paddingBottom: 100 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.n900,
    paddingHorizontal: Spacing.xxl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl,
  },
  greeting: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.white },
  physioName: { fontSize: FontSize.sm, color: Colors.n400, marginTop: 4 },
  avatar: {
    width: 44, height: 44,
    borderRadius: 22,
    backgroundColor: Colors.p600,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: Colors.white, fontWeight: FontWeight.bold, fontSize: FontSize.md },

  promAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.info,
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.lg,
    gap: Spacing.md,
  },
  // FIX: added missing promAlertIcon style
  promAlertIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  promAlertText: { flex: 1 },
  promAlertTitle: { color: Colors.white, fontWeight: FontWeight.bold, fontSize: FontSize.base },
  promAlertSub: { color: 'rgba(255,255,255,0.8)', fontSize: FontSize.xs, marginTop: 2 },
  promAlertArrow: { color: Colors.white, fontSize: FontSize.xl },

  apptCard: { margin: Spacing.xxl, marginBottom: 0 },
  apptHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  apptLabel: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.n500, textTransform: 'uppercase', letterSpacing: 0.5 },
  apptDate: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n900 },
  apptTime: { fontSize: FontSize.base, color: Colors.p500, fontWeight: FontWeight.semibold, marginTop: 3 },
  apptFee: { fontSize: FontSize.sm, color: Colors.n500, marginTop: Spacing.sm },

  section: { paddingHorizontal: Spacing.xxl, marginTop: Spacing.xxl },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  sectionTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.n900 },
  seeAll: { fontSize: FontSize.sm, color: Colors.p500, fontWeight: FontWeight.semibold },

  exerciseList: { gap: Spacing.sm },
  exerciseCard: { padding: Spacing.md },
  exerciseRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  exerciseNum: {
    width: 32, height: 32,
    borderRadius: 16,
    backgroundColor: Colors.p50,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  exerciseNumText: { color: Colors.p800, fontWeight: FontWeight.bold, fontSize: FontSize.sm },
  exerciseInfo: { flex: 1 },
  exerciseName: { fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.n900 },
  exerciseMeta: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3 },
  exerciseHabit: { fontSize: FontSize.xs, color: Colors.p700, marginTop: 3 },
  startBtn: {
    backgroundColor: Colors.p500,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  startBtnText: { color: Colors.white, fontSize: FontSize.xs, fontWeight: FontWeight.bold },

  noProgram: { alignItems: 'center', padding: Spacing.xxl, gap: Spacing.md },
  noProgramText: { fontSize: FontSize.sm, color: Colors.n500, textAlign: 'center', lineHeight: 22 },

  assessmentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.p50,
    marginHorizontal: Spacing.xxl,
    marginTop: Spacing.xxl,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.p200,
  },
  assessmentText: { flex: 1 },
  assessmentTitle: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.p900 },
  assessmentSub: { fontSize: FontSize.xs, color: Colors.p700, marginTop: 2 },
  assessmentArrow: { fontSize: FontSize.xl, color: Colors.p500 },

  quickActions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  quickAction: {
    width: '47%',
    padding: Spacing.xl,
    borderRadius: Radius.lg,
    backgroundColor: Colors.white,
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.n200,
    ...Shadow.sm,
  },
  quickActionIconWrap: {
    padding: Spacing.sm,
    backgroundColor: Colors.p50,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionText: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.n700, textAlign: 'center' },
})
