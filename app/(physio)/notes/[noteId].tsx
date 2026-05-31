import React from 'react'
import {
  View, Text, StyleSheet, ScrollView,
  RefreshControl, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { Clock, Lock, AlertTriangle } from 'lucide-react-native'
import { api } from '../../../src/api/client'
import { Card } from '../../../src/components/ui/Card'
import { Badge } from '../../../src/components/ui/Badge'
import { Button } from '../../../src/components/ui/Button'
import { BackButton } from '../../../src/components/ui/BackButton'
import {
  Colors, FontSize, FontWeight, Spacing, Radius,
} from '../../../src/theme'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={s.wrap}>
      <Text style={s.title}>{title}</Text>
      <Card style={s.card}>{children}</Card>
    </View>
  )
}
const s = StyleSheet.create({
  wrap: { marginBottom: Spacing.xl },
  title: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.n500,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: Spacing.sm,
  },
  card: { padding: Spacing.lg },
})

function NotesField({ value }: { value?: string | null }) {
  if (!value) {
    return <Text style={styles.emptyValue}>Not recorded</Text>
  }
  return <Text style={styles.notesText}>{value}</Text>
}

// ─── MAIN SCREEN ─────────────────────────────────────────────
export default function NoteDetail() {
  const { noteId } = useLocalSearchParams<{ noteId: string }>()

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['note-detail', noteId],
    queryFn: async () =>
      (await api.get(`/physio/daily-notes/${noteId}`)).data,
    enabled: !!noteId,
  })

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator color={Colors.p500} size="large" />
        </View>
      </SafeAreaView>
    )
  }

  if (!data) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <BackButton color={Colors.p400} />
          <Text style={styles.headerTitle}>Session Note</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.center}>
          <Text style={styles.emptyText}>Session note not found</Text>
        </View>
      </SafeAreaView>
    )
  }

  const isLocked = data.lockStatus === 'LOCKED'
  const canEdit = !isLocked

  const savedAt = new Date(data.savedAt)
  const hoursElapsed = (Date.now() - savedAt.getTime()) / (1000 * 60 * 60)
  const hoursRemaining = Math.max(0, 24 - Math.floor(hoursElapsed))

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <BackButton color={Colors.p400} />
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Session Note</Text>
          <Text style={styles.headerSubtitle}>
            {new Date(data.createdAt).toLocaleDateString('en-NG', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
        </View>
        {isLocked
          ? <Badge label="Locked" variant="neutral" />
          : <Badge label="Editable" variant="success" />
        }
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={Colors.p500} />
        }
      >
        {/* Status banner */}
        <View style={[styles.statusBanner, isLocked && styles.statusBannerLocked]}>
          {isLocked
            ? <Lock size={14} color={Colors.n500} strokeWidth={2} />
            : <Clock size={14} color={Colors.p500} strokeWidth={2} />
          }
          <Text style={[styles.statusText, isLocked && styles.statusTextLocked]}>
            {isLocked
              ? `Locked since ${new Date(data.lockedAt ?? data.savedAt).toLocaleDateString('en-NG')}. Amendments require a documented reason.`
              : `Editable for ${hoursRemaining} more hour${hoursRemaining === 1 ? '' : 's'}.`
            }
          </Text>
        </View>

        {/* Reassessment flag */}
        {data.reassessmentDue && (
          <View style={styles.reassessBanner}>
            <AlertTriangle size={14} color={Colors.warning} strokeWidth={2} />
            <Text style={styles.reassessText}>
              Reassessment flagged — a clinical alert has been raised
            </Text>
          </View>
        )}

        {/* Subjective update */}
        <Section title="Subjective update">
          <NotesField value={data.subjectiveUpdate} />
        </Section>

        {/* Treatment administered */}
        <Section title="Treatment administered">
          <NotesField value={data.treatmentAdministered} />
        </Section>

        {/* Objective measurements */}
        {data.objectiveMeasurements && (
          <Section title="Objective measurements">
            <NotesField
              value={
                data.objectiveMeasurements?.notes
                ?? (typeof data.objectiveMeasurements === 'string'
                  ? data.objectiveMeasurements
                  : JSON.stringify(data.objectiveMeasurements, null, 2))
              }
            />
          </Section>
        )}

        {/* Response */}
        <Section title="Response to treatment">
          <NotesField value={data.responseToTreatment} />
        </Section>

        {/* Plan for next session */}
        <Section title="Plan for next session">
          <NotesField value={data.nextSessionPlan} />
        </Section>

        {/* Meta */}
        <Section title="Session metadata">
          <Text style={styles.metaRow}>
            Saved: {new Date(data.savedAt).toLocaleString('en-NG')}
          </Text>
          {data.sttUsed && (
            <Text style={[styles.metaRow, { marginTop: Spacing.xs }]}>
              Speech-to-text was used in this note
            </Text>
          )}
        </Section>

        {/* Edit button */}
        {canEdit && (
          <Button
            label="Edit note"
            onPress={() => router.push(
              `/(physio)/notes/new?patientId=${data.patientId}&editId=${noteId}` as any
            )}
            variant="secondary"
            size="lg"
            style={{ marginTop: Spacing.xl }}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xxl },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.n900,
    gap: Spacing.md,
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.white,
  },
  headerSubtitle: {
    fontSize: FontSize.xs,
    color: Colors.n400,
    marginTop: 2,
  },

  content: {
    padding: Spacing.xxl,
    paddingBottom: 80,
  },

  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.p50 ?? '#F0FDFA',
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  statusBannerLocked: { backgroundColor: Colors.n100 ?? '#F3F4F6' },
  statusText: { fontSize: FontSize.xs, color: Colors.p700, flex: 1 },
  statusTextLocked: { color: Colors.n600 },

  reassessBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.warningBg ?? '#FEF3C7',
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.xl,
  },
  reassessText: {
    fontSize: FontSize.xs,
    color: Colors.warning,
    fontWeight: FontWeight.semibold,
    flex: 1,
  },

  notesText: {
    fontSize: FontSize.sm,
    color: Colors.n800,
    lineHeight: 20,
  },
  emptyValue: {
    fontSize: FontSize.sm,
    color: Colors.n400,
    fontStyle: 'italic',
  },

  metaRow: {
    fontSize: FontSize.xs,
    color: Colors.n500,
  },

  emptyText: { fontSize: FontSize.md, color: Colors.n500 },
})
