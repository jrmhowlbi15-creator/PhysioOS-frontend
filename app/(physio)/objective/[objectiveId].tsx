import React from 'react'
import {
  View, Text, StyleSheet, ScrollView, Platform,
  RefreshControl, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { Clock, Lock } from 'lucide-react-native'
import { api } from '../../../src/api/client'
import { Card } from '../../../src/components/ui/Card'
import { Badge } from '../../../src/components/ui/Badge'
import { Button } from '../../../src/components/ui/Button'
import { BackButton } from '../../../src/components/ui/BackButton'
import {
  Colors, FontSize, FontWeight, Spacing, Radius,
} from '../../../src/theme'

// ─── SECTION CARD ────────────────────────────────────────────
function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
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

// ─── FIELD ROW ───────────────────────────────────────────────
function Field({
  label, value,
}: {
  label: string
  value?: string | number | null
}) {
  if (value === null || value === undefined || value === '') return null
  return (
    <View style={f.row}>
      <Text style={f.label}>{label}</Text>
      <Text style={f.value}>{String(value)}</Text>
    </View>
  )
}
const f = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.n100,
    gap: Spacing.md,
  },
  label: {
    width: 160,
    fontSize: FontSize.xs,
    color: Colors.n500,
    fontWeight: FontWeight.medium,
    paddingTop: 2,
    flexShrink: 0,
  },
  value: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.n800,
    lineHeight: 20,
  },
})

// ─── ARRAY DISPLAY ───────────────────────────────────────────
function ListBlock({ items }: { items?: string[] | null }) {
  if (!items || items.length === 0) return <Text style={lb.empty}>None</Text>
  return (
    <View style={lb.wrap}>
      {items.map((item, i) => (
        <View key={i} style={lb.row}>
          <Text style={lb.dot}>•</Text>
          <Text style={lb.text}>{item}</Text>
        </View>
      ))}
    </View>
  )
}
const lb = StyleSheet.create({
  wrap: { gap: Spacing.xs },
  row: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start' },
  dot: { color: Colors.p500, fontSize: FontSize.md, lineHeight: 20 },
  text: { flex: 1, fontSize: FontSize.sm, color: Colors.n800, lineHeight: 20 },
  empty: { fontSize: FontSize.sm, color: Colors.n400, fontStyle: 'italic' },
})

// ─── JSON TABLE for ROM, MRC, etc. ───────────────────────────
function StructuredTable({ rows }: { rows?: any[] | null }) {
  if (!rows || rows.length === 0) {
    return <Text style={lb.empty}>None recorded</Text>
  }
  return (
    <View style={st.wrap}>
      {rows.map((row, i) => (
        <View key={i} style={st.row}>
          {Object.entries(row).map(([key, val]) => {
            if (val === null || val === undefined || val === '') return null
            return (
              <View key={key} style={st.cell}>
                <Text style={st.cellLabel}>{key}</Text>
                <Text style={st.cellValue}>{String(val)}</Text>
              </View>
            )
          })}
        </View>
      ))}
    </View>
  )
}
const st = StyleSheet.create({
  wrap: { gap: Spacing.md },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    padding: Spacing.sm,
    backgroundColor: Colors.n50,
    borderRadius: Radius.sm,
  },
  cell: { minWidth: 120 },
  cellLabel: {
    fontSize: 10,
    color: Colors.n500,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cellValue: {
    fontSize: FontSize.sm,
    color: Colors.n800,
    fontWeight: FontWeight.medium,
    marginTop: 2,
  },
})

// ─── MAIN SCREEN ─────────────────────────────────────────────
export default function ObjectiveDetail() {
  const { objectiveId } = useLocalSearchParams<{ objectiveId: string }>()

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['objective-detail', objectiveId],
    queryFn: async () =>
      (await api.get(`/physio/objective/${objectiveId}`)).data,
    enabled: !!objectiveId,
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
          <Text style={styles.headerTitle}>Assessment</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.center}>
          <Text style={styles.emptyText}>Assessment not found</Text>
        </View>
      </SafeAreaView>
    )
  }

  const isLocked = data.lockStatus === 'LOCKED'
  const canEdit = !isLocked

  // Calculate edit window remaining
  const savedAt = new Date(data.savedAt)
  const hoursElapsed = (Date.now() - savedAt.getTime()) / (1000 * 60 * 60)
  const hoursRemaining = Math.max(0, 24 - Math.floor(hoursElapsed))

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <BackButton color={Colors.p400} />
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Objective Assessment</Text>
          <Text style={styles.headerSubtitle}>
            {data.clinicalUnit} — {data.assessmentStyle}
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
              : `Editable for ${hoursRemaining} more hour${hoursRemaining === 1 ? '' : 's'}. Locks automatically 24h after save.`
            }
          </Text>
        </View>

        {/* Meta */}
        <Section title="Assessment details">
          <Field label="Saved" value={new Date(data.savedAt).toLocaleString('en-NG')} />
          <Field label="Clinical unit" value={data.clinicalUnit} />
          <Field label="Style" value={data.assessmentStyle} />
        </Section>

        {/* Observation */}
        {data.observationNotes && (
          <Section title="Observation">
            <Text style={styles.notesText}>{data.observationNotes}</Text>
          </Section>
        )}

        {/* Palpation */}
        {data.palpationNotes && (
          <Section title="Palpation">
            <Text style={styles.notesText}>{data.palpationNotes}</Text>
          </Section>
        )}

        {/* ROM */}
        {(data.rangeOfMotion?.length > 0 || data.romNotes) && (
          <Section title="Range of motion">
            <StructuredTable rows={data.rangeOfMotion} />
            {data.romNotes && (
              <Text style={[styles.notesText, { marginTop: Spacing.md }]}>
                {data.romNotes}
              </Text>
            )}
          </Section>
        )}

        {/* Muscle power */}
        {(data.musclePowerData?.length > 0 || data.musclePowerNotes) && (
          <Section title="Muscle power">
            {data.musclePowerMode && (
              <Field label="Mode" value={data.musclePowerMode} />
            )}
            <View style={{ marginTop: Spacing.sm }}>
              <StructuredTable rows={data.musclePowerData} />
            </View>
            {data.musclePowerNotes && (
              <Text style={[styles.notesText, { marginTop: Spacing.md }]}>
                {data.musclePowerNotes}
              </Text>
            )}
          </Section>
        )}

        {/* Special tests */}
        {data.specialTests?.length > 0 && (
          <Section title="Special tests">
            <StructuredTable rows={data.specialTests} />
          </Section>
        )}

        {/* Neurological */}
        {(data.neurologicalScreen || data.neurologicalNotes) && (
          <Section title="Neurological screen">
            {data.neurologicalNotes && (
              <Text style={styles.notesText}>{data.neurologicalNotes}</Text>
            )}
          </Section>
        )}

        {/* Outcome measures */}
        {data.outcomeMeasuresSelected?.length > 0 && (
          <Section title="Outcome measures">
            <ListBlock items={data.outcomeMeasuresSelected} />
          </Section>
        )}

        {/* ICF */}
        {(data.icfBodyFunction || data.icfActivity || data.icfParticipation || data.icfContextual) && (
          <Section title="ICF framework">
            <Field label="Body function" value={data.icfBodyFunction} />
            <Field label="Activity" value={data.icfActivity} />
            <Field label="Participation" value={data.icfParticipation} />
            <Field label="Contextual" value={data.icfContextual} />
          </Section>
        )}

        {/* Clinical impression */}
        {(data.clinicalImpression || data.problemList?.length > 0) && (
          <Section title="Clinical impression">
            {data.clinicalImpression && (
              <Text style={styles.notesText}>{data.clinicalImpression}</Text>
            )}
            {data.problemList?.length > 0 && (
              <View style={{ marginTop: Spacing.md }}>
                <Text style={styles.subTitle}>Problem list</Text>
                <ListBlock items={data.problemList} />
              </View>
            )}
          </Section>
        )}

        {/* Treatment plan */}
        {(data.proposedInterventions?.length > 0 || data.shortTermGoal || data.longTermGoal) && (
          <Section title="Treatment plan">
            {data.proposedInterventions?.length > 0 && (
              <>
                <Text style={styles.subTitle}>Proposed interventions</Text>
                <ListBlock items={data.proposedInterventions} />
              </>
            )}
            {data.sessionsPerWeek && (
              <View style={{ marginTop: Spacing.md }}>
                <Field label="Sessions / week" value={data.sessionsPerWeek} />
                <Field label="Duration (weeks)" value={data.estimatedDurationWeeks} />
              </View>
            )}
            {data.shortTermGoal && (
              <View style={{ marginTop: Spacing.md }}>
                <Text style={styles.subTitle}>Short-term goal</Text>
                <Text style={styles.notesText}>{data.shortTermGoal}</Text>
              </View>
            )}
            {data.longTermGoal && (
              <View style={{ marginTop: Spacing.md }}>
                <Text style={styles.subTitle}>Long-term goal</Text>
                <Text style={styles.notesText}>{data.longTermGoal}</Text>
              </View>
            )}
            <View style={{ marginTop: Spacing.md }}>
              <Field label="Home program required" value={data.homeProgamRequired ? 'Yes' : 'No'} />
              {data.referralRequired && (
                <Field label="Referral" value={data.referralRequired} />
              )}
            </View>
          </Section>
        )}

        {/* Edit button if still editable */}
        {canEdit && (
          <Button
            label="Edit assessment"
            onPress={() => router.push(
              `/(physio)/objective/new?patientId=${data.patientId}&editId=${objectiveId}` as any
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
    marginBottom: Spacing.xl,
  },
  statusBannerLocked: { backgroundColor: Colors.n100 ?? '#F3F4F6' },
  statusText: { fontSize: FontSize.xs, color: Colors.p700, flex: 1 },
  statusTextLocked: { color: Colors.n600 },

  notesText: {
    fontSize: FontSize.sm,
    color: Colors.n800,
    lineHeight: 20,
  },

  subTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.n500,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.xs,
  },

  emptyText: { fontSize: FontSize.md, color: Colors.n500 },
})
