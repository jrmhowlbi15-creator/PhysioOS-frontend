import React, { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { FileText, Upload, Mail, Stethoscope } from 'lucide-react-native'
import { Card } from '../../../src/components/ui/Card'
import { Badge } from '../../../src/components/ui/Badge'
import { Button } from '../../../src/components/ui/Button'
import { BackButton } from '../../../src/components/ui/BackButton'
import {
  Colors, FontSize, FontWeight,
  Spacing, Radius,
} from '../../../src/theme'
import { api } from '../../../src/api/client'

// ─── TAB LABELS ─────────────────────────────────────────────
const TABS = ['Overview', 'Assessments', 'Sessions', 'Program', 'PROM', 'Billing', 'Letters',]

// ─── SECTION CARD ────────────────────────────────────────────
function RecordSection({
  title,
  children,
  action,
}: {
  title: string
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <View style={rs.wrap}>
      <View style={rs.header}>
        <Text style={rs.title}>{title}</Text>
        {action}
      </View>
      {children}
    </View>
  )
}
const rs = StyleSheet.create({
  wrap: { marginBottom: Spacing.xxl },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.n500,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
})

// ─── SOAP ROW ────────────────────────────────────────────────
function SoapRow({ label, value, flag }: { label: string; value?: string | null; flag?: boolean }) {
  if (!value) return null
  return (
    <View style={sr.row}>
      <Text style={sr.label}>{label}</Text>
      <Text style={[sr.value, flag && sr.flagValue]} numberOfLines={4}>{value}</Text>
    </View>
  )
}
const sr = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.n100,
    gap: Spacing.md,
  },
  label: {
    width: 130,
    fontSize: FontSize.xs,
    color: Colors.n500,
    fontWeight: FontWeight.medium,
    paddingTop: 2,
    flexShrink: 0,
  },
  value: { flex: 1, fontSize: FontSize.sm, color: Colors.n800, lineHeight: 20 },
  flagValue: { color: Colors.danger, fontWeight: FontWeight.semibold },
})

// ─── STAT BOX ────────────────────────────────────────────────
function StatBox({
  label,
  value,
  sub,
  color,
}: {
  label: string
  value: string | number
  sub?: string
  color?: string
}) {
  return (
    <View style={stb.box}>
      <Text style={[stb.value, color ? { color } : {}]}>{value}</Text>
      <Text style={stb.label}>{label}</Text>
      {sub && <Text style={stb.sub}>{sub}</Text>}
    </View>
  )
}
const stb = StyleSheet.create({
  box: { flex: 1, alignItems: 'center', padding: Spacing.md },
  value: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.n900 },
  label: { fontSize: FontSize.xs, color: Colors.n500, textAlign: 'center', marginTop: 3 },
  sub: { fontSize: FontSize.xs, color: Colors.n400, marginTop: 2 },
})

// ─── MAIN SCREEN ─────────────────────────────────────────────
export default function PatientRecord() {
  const { patientId } = useLocalSearchParams<{ patientId: string }>()
  const [activeTab, setActiveTab] = useState(0)

  // ── Queries ───────────────────────────────────────────────
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['patient-record', patientId],
    queryFn: async () => (await api.get(`/physio/patients/${patientId}`)).data,
    enabled: !!patientId,
  })

  const { data: subjectives } = useQuery({
    queryKey: ['patient-subjectives', patientId],
    queryFn: async () => (await api.get(`/physio/patients/${patientId}/subjectives`)).data,
    enabled: !!patientId,
  })

  const { data: objectives } = useQuery({
    queryKey: ['patient-objectives', patientId],
    queryFn: async () => (await api.get(`/physio/patients/${patientId}/objectives`)).data,
    enabled: !!patientId,
  })

  const { data: dailyNotes } = useQuery({
    queryKey: ['patient-notes', patientId],
    queryFn: async () => (await api.get(`/physio/patients/${patientId}/daily-notes`)).data,
    enabled: !!patientId,
  })

  const { data: goals } = useQuery({
    queryKey: ['patient-goals', patientId],
    queryFn: async () => (await api.get(`/physio/patients/${patientId}/goals`)).data,
    enabled: !!patientId,
  })

  const { data: proms } = useQuery({
    queryKey: ['patient-proms', patientId],
    queryFn: async () => (await api.get(`/physio/patients/${patientId}/proms`)).data,
    enabled: !!patientId,
  })

  const { data: compliance } = useQuery({
    queryKey: ['patient-compliance', patientId],
    queryFn: async () => (await api.get(`/physio/patients/${patientId}/home-programs/compliance`)).data,
    enabled: !!patientId,
  })

  const { data: invoices } = useQuery({
    queryKey: ['physio-invoices', patientId],
    queryFn: async () => (await api.get('/physio/invoices', { params: { patientId } })).data,
    enabled: !!patientId,
  })

  const { data: letters } = useQuery({
    queryKey: ['patient-letters', patientId],
    queryFn: async () => (await api.get(`/physio/patients/${patientId}/letters`)).data,
    enabled: !!patientId,
  })

  const patient = data?.profile
  const appts = data?.appointments ?? []
  const latestSubj = subjectives?.[0]
  const notesList = dailyNotes?.data ?? []
  const goalsList = goals ?? []
  const promList = proms?.assignments ?? []
  const invoiceList = invoices?.data ?? []
  const letterList = letters ?? []

  const hasRedFlag = latestSubj?.redFlagResponses?.anyFlagged

  if (!patient && !isLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: Colors.n500 }}>Patient not found</Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safe}>

      {/* Patient header */}
      <View style={styles.patientHeader}>
        <View style={styles.phTop}>
          {/* ─── FIX: Unified BackButton instead of inline "←" ─── */}


          <View style={styles.phAvatar}>
            <Text style={styles.phAvatarText}>
              {patient?.fullName?.split(' ').map((n: string) => n[0]).join('').slice(0, 2) ?? '—'}
            </Text>
          </View>
          <View style={styles.phInfo}>
            <Text style={styles.phName}>{patient?.fullName ?? 'Loading…'}</Text>
            <Text style={styles.phMeta}>
              {[
                patient?.sex,
                patient?.dateOfBirth
                  ? `${Math.floor((Date.now() - new Date(patient.dateOfBirth).getTime()) / 3.156e10)}y`
                  : null,
                patient?.stateOfResidence,
              ].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <View style={styles.phBadges}>
            {hasRedFlag && <Badge label="Red flag" variant="danger" />}
            {latestSubj?.status === 'PENDING_VALIDATION' && (
              <Badge label="Needs review" variant="warning" />
            )}
          </View>

          {/* ─── Export moved to header — cross-tab utility ─── */}
          <TouchableOpacity
            style={styles.exportBtn}
            onPress={() => router.push(`/(physio)/exports/new?patientId=${patientId}` as any)}
            accessibilityLabel="Export patient record"
          >
            <Upload size={18} color={Colors.n400} strokeWidth={1.75} />
          </TouchableOpacity>
        </View>

        {/* Quick stats */}
        <View style={styles.quickStats}>
          <StatBox
            label="Sessions"
            value={appts.filter((a: any) => a.status === 'COMPLETED').length}
          />
          <View style={styles.statDivider} />
          <StatBox
            label="Compliance"
            value={`${compliance?.overallCompliancePercent ?? 0}%`}
            color={
              (compliance?.overallCompliancePercent ?? 0) >= 70 ? Colors.p500
                : (compliance?.overallCompliancePercent ?? 0) >= 40 ? Colors.warning
                  : Colors.danger
            }
          />
          <View style={styles.statDivider} />
          <StatBox
            label="PROMs done"
            value={proms?.results?.length ?? 0}
          />
          <View style={styles.statDivider} />
          <StatBox
            label="Outstanding"
            value={`₦${invoiceList.filter((i: any) => i.status === 'PENDING').reduce((s: number, i: any) => s + Number(i.amount), 0).toLocaleString()}`}
            color={Colors.warning}
          />
        </View>

        {/* ─── REMOVED: Quick actions row ───────────────────────
            Previously had New assessment / Session note / Home program /
            Send PROM / Export record. These duplicated the tab nav
            and added visual noise. Each action is now contextual to
            its relevant tab as a "+ New X" button at the top of that
            tab. Export was moved to the header as it's cross-tab. */}
      </View>

      {/* Tab bar */}
      <View style={styles.tabBarContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabBarScrollContent}
          style={styles.tabBar}
        >
          {TABS.map((tab, i) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === i && styles.tabActive]}
              onPress={() => setActiveTab(i)}
            >
              <Text
                style={[styles.tabText, activeTab === i && styles.tabTextActive]}
                numberOfLines={1}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Tab content */}
      <ScrollView
        contentContainerStyle={styles.tabContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={Colors.p500} />
        }
      >

        {/* ── OVERVIEW TAB ── (no create action — read-only summary) */}
        {activeTab === 0 && (
          <View>
            <RecordSection title="Patient details">
              <Card style={styles.soapCard} padded={false}>
                <SoapRow label="Full name" value={patient?.fullName} />
                <SoapRow label="Date of birth" value={patient?.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString('en-NG') : null} />
                <SoapRow label="Sex" value={patient?.sex} />
                <SoapRow label="Occupation" value={patient?.occupation} />
                <SoapRow label="State" value={patient?.stateOfResidence} />
                <SoapRow label="LGA" value={patient?.lga} />
                <SoapRow label="State of origin" value={patient?.stateOfOrigin} />
                <SoapRow label="SMS number" value={patient?.phoneSms} />
                <SoapRow label="WhatsApp" value={patient?.phoneWhatsapp} />
                <SoapRow label="Best time of day" value={patient?.bestTimeOfDay} />
                <SoapRow label="Anchor habit" value={patient?.anchorHabit} />
              </Card>
            </RecordSection>

            {latestSubj && (
              <RecordSection title="Latest pre-assessment (subjective)">
                <Card style={styles.soapCard} padded={false}>
                  <View style={styles.soapHdr}>
                    <Text style={styles.soapHdrTitle}>
                      {new Date(latestSubj.createdAt).toLocaleDateString('en-NG', {
                        day: 'numeric', month: 'long', year: 'numeric',
                      })}
                    </Text>
                    <View style={styles.soapHdrRight}>
                      {(latestSubj.lockStatus === 'LOCKED' || latestSubj.status === 'VALIDATED')
                        ? <Badge label={latestSubj.status === 'VALIDATED' ? 'Validated' : 'Locked'} variant="neutral" />
                        : <Badge label="Editable" variant="success" />
                      }
                      {latestSubj.status === 'PENDING_VALIDATION' && (
                        <TouchableOpacity
                          style={styles.validateBtn}
                          onPress={() => router.push(`/(physio)/assessment/validate?id=${latestSubj.id}&patientId=${patientId}` as any)}
                        >
                          <Text style={styles.validateBtnText}>Validate →</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                  <SoapRow label="Chief complaint" value={latestSubj.chiefComplaint} />
                  <SoapRow label="Clinical unit" value={latestSubj.confirmedUnit ?? latestSubj.suggestedUnit} />
                  <SoapRow label="Body regions" value={latestSubj.bodyRegions?.join(', ')} />
                  <SoapRow label="BMI" value={latestSubj.bmi ? `${latestSubj.bmi} (Height: ${latestSubj.heightCm}cm · Weight: ${latestSubj.weightKg}kg)` : null} />
                  <SoapRow label="NRS now / worst" value={latestSubj.nrsNow != null ? `${latestSubj.nrsNow}/10 now · ${latestSubj.nrsWorst}/10 worst · ${latestSubj.nrsBest}/10 best` : null} />
                  <SoapRow label="Onset" value={latestSubj.onsetType} />
                  <SoapRow label="Duration" value={latestSubj.durationCategory} />
                  <SoapRow label="Cannot do" value={latestSubj.activitiesCannotDo} />
                  <SoapRow label="Difficult" value={latestSubj.activitiesDifficult} />
                  <SoapRow label="Patient goals" value={latestSubj.patientGoals} />
                  <SoapRow
                    label="Red flags"
                    value={hasRedFlag ? 'RED FLAG RAISED — see details' : 'None flagged'}
                    flag={hasRedFlag}
                  />
                  {latestSubj.physioNotes && (
                    <SoapRow label="Physio notes" value={latestSubj.physioNotes} />
                  )}
                </Card>
              </RecordSection>
            )}

            {goalsList.length > 0 && (
              <RecordSection title="Treatment goals">
                <View style={styles.goalList}>
                  {goalsList.map((g: any) => (
                    <Card key={g.id} style={styles.goalCard}>
                      <View style={styles.goalRow}>
                        <View style={[
                          styles.goalDot,
                          g.status === 'achieved' && styles.goalDotDone,
                        ]} />
                        <View style={styles.goalInfo}>
                          <Text style={styles.goalText}>{g.goalText}</Text>
                          {g.targetDate && (
                            <Text style={styles.goalTarget}>
                              Target: {new Date(g.targetDate).toLocaleDateString('en-NG')} · {g.status}
                            </Text>
                          )}
                        </View>
                      </View>
                    </Card>
                  ))}
                </View>
              </RecordSection>
            )}
          </View>
        )}

        {/* ── ASSESSMENTS TAB ── contextual "+ New assessment" */}
        {activeTab === 1 && (
          <View>
            <RecordSection
              title="Objective assessments (physio only)"
              action={
                <Button
                  label="+ New assessment"
                  onPress={() => router.push(`/(physio)/objective/new?patientId=${patientId}` as any)}
                  variant="secondary"
                  size="sm"
                />
              }
            >
              {objectives && objectives.length > 0 ? objectives.map((obj: any) => (
                <TouchableOpacity
                  key={obj.id}
                  onPress={() => router.push(`/(physio)/objective/${obj.id}` as any)}
                >
                  <Card style={styles.listCard}>
                    <View style={styles.listCardRow}>
                      <View>
                        <Text style={styles.listCardTitle}>{obj.clinicalUnit} — {obj.assessmentStyle}</Text>
                        <Text style={styles.listCardSub}>
                          {new Date(obj.savedAt).toLocaleDateString('en-NG', {
                            day: 'numeric', month: 'short', year: 'numeric',
                          })}
                        </Text>
                      </View>
                      <View style={styles.listCardRight}>
                        <Badge
                          label={obj.lockStatus === 'LOCKED' ? 'Locked' : 'Editable'}
                          variant={obj.lockStatus === 'LOCKED' ? 'neutral' : 'success'}
                        />
                        <Text style={styles.listCardArrow}>→</Text>
                      </View>
                    </View>
                  </Card>
                </TouchableOpacity>
              )) : (
                <Card style={styles.emptyCard}>
                  <Text style={styles.emptyText}>No objective assessments yet</Text>
                </Card>
              )}
            </RecordSection>
          </View>
        )}

        {/* ── SESSIONS TAB ── contextual "+ Session note" */}
        {activeTab === 2 && (
          <View>
            <RecordSection
              title="Session notes"
              action={
                <Button
                  label="+ Session note"
                  onPress={() => router.push(`/(physio)/notes/new?patientId=${patientId}` as any)}
                  variant="secondary"
                  size="sm"
                />
              }
            >
              {notesList.length > 0 ? notesList.map((note: any) => (
                <TouchableOpacity
                  key={note.id}
                  onPress={() => router.push(`/(physio)/notes/${note.id}` as any)}
                >
                  <Card style={styles.listCard}>
                    <View style={styles.listCardRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.listCardTitle}>
                          {new Date(note.createdAt).toLocaleDateString('en-NG', {
                            weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
                          })}
                        </Text>
                        {note.treatmentAdministered && (
                          <Text style={styles.listCardSub} numberOfLines={2}>
                            {note.treatmentAdministered}
                          </Text>
                        )}
                        {note.reassessmentDue && (
                          <Badge label="Reassessment due" variant="warning" />
                        )}
                      </View>
                      <View style={styles.listCardRight}>
                        <Badge
                          label={note.lockStatus === 'LOCKED' ? 'Locked' : 'Editable'}
                          variant={note.lockStatus === 'LOCKED' ? 'neutral' : 'success'}
                        />
                        <Text style={styles.listCardArrow}>→</Text>
                      </View>
                    </View>
                  </Card>
                </TouchableOpacity>
              )) : (
                <Card style={styles.emptyCard}>
                  <Text style={styles.emptyText}>No session notes yet</Text>
                </Card>
              )}
            </RecordSection>
          </View>
        )}

        {/* ── PROGRAM TAB ── contextual "+ New program" */}
        {activeTab === 3 && (
          <View>
            <RecordSection
              title="Home program"
              action={
                <Button
                  label="+ New program"
                  onPress={() => router.push(`/(physio)/programs/new?patientId=${patientId}` as any)}
                  variant="secondary"
                  size="sm"
                />
              }
            >
              {compliance ? (
                <Card style={styles.complianceCard} padded={false}>
                  <View style={styles.complianceBig}>
                    <Text style={[
                      styles.complianceBigNum,
                      {
                        color: compliance.overallCompliancePercent >= 70
                          ? Colors.p500
                          : compliance.overallCompliancePercent >= 40
                            ? Colors.warning
                            : Colors.danger,
                      },
                    ]}>
                      {compliance.overallCompliancePercent}%
                    </Text>
                    <Text style={styles.complianceBigLabel}>Overall home program compliance</Text>
                  </View>
                  {compliance.exerciseBreakdown?.map((ex: any) => (
                    <View key={ex.exerciseName} style={styles.complianceRow}>
                      <Text style={styles.complianceExName} numberOfLines={1}>
                        {ex.exerciseName}
                      </Text>
                      <View style={styles.complianceBar}>
                        <View style={[
                          styles.complianceFill,
                          {
                            width: `${ex.compliancePercent}%`,
                            backgroundColor: ex.compliancePercent >= 70
                              ? Colors.p500
                              : ex.compliancePercent >= 40
                                ? Colors.warning
                                : Colors.danger,
                          } as any,
                        ]} />
                      </View>
                      <Text style={styles.compliancePct}>{ex.compliancePercent}%</Text>
                    </View>
                  ))}
                </Card>
              ) : (
                <Card style={styles.emptyCard}>
                  <Text style={styles.emptyText}>No active home program</Text>
                </Card>
              )}
            </RecordSection>
          </View>
        )}

        {/* ── PROMs TAB ── contextual "+ Send PROM" */}
        {activeTab === 4 && (
          <View>
            <RecordSection
              title="PROM history"
              action={
                <Button
                  label="+ Send PROM"
                  onPress={() => router.push(`/(physio)/proms/send?patientId=${patientId}` as any)}
                  variant="secondary"
                  size="sm"
                />
              }
            >
              {promList.length > 0 ? promList.map((p: any) => {
                const result = proms?.results?.find((r: any) => r.promAssignment?.promTool === p.promTool)
                return (
                  <Card key={p.id} style={styles.listCard}>
                    <View style={styles.listCardRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.listCardTitle}>{p.promTool.replace(/_/g, ' ')}</Text>
                        <Text style={styles.listCardSub}>
                          Sent: {new Date(p.sentAt).toLocaleDateString('en-NG')} · {p.trigger}
                        </Text>
                        {result && (
                          <Text style={styles.promScore}>
                            Score: {result.calculatedScore ?? '—'} · {result.interpretationBand}
                          </Text>
                        )}
                      </View>
                      <Badge
                        label={p.status}
                        variant={p.status === 'COMPLETED' ? 'success' : p.status === 'SENT' ? 'info' : 'neutral'}
                      />
                    </View>
                  </Card>
                )
              }) : (
                <Card style={styles.emptyCard}>
                  <Text style={styles.emptyText}>No PROMs sent yet</Text>
                </Card>
              )}
            </RecordSection>
          </View>
        )}

        {/* ── BILLING TAB ── (no create action — invoices generated automatically) */}
        {activeTab === 5 && (
          <View>
            <RecordSection title="Invoices">
              {invoiceList.length > 0 ? invoiceList.map((inv: any) => (
                <Card key={inv.id} style={styles.invoiceCard}>
                  <View style={styles.invoiceRow}>
                    <View>
                      <Text style={styles.invoiceAmount}>
                        ₦{Number(inv.amount).toLocaleString()}
                      </Text>
                      <Text style={styles.invoiceDate}>
                        {new Date(inv.createdAt).toLocaleDateString('en-NG')}
                        {' · '}{inv.billingMode}
                      </Text>
                    </View>
                    <Badge
                      label={inv.status}
                      variant={inv.status === 'PAID' ? 'success' : inv.status === 'PENDING' ? 'warning' : 'neutral'}
                    />
                  </View>
                </Card>
              )) : (
                <Card style={styles.emptyCard}>
                  <Text style={styles.emptyText}>No invoices yet</Text>
                </Card>
              )}
            </RecordSection>
          </View>
        )}

        {/* ── DOCUMENTS TAB ── contextual "+ Upload" */}
        {activeTab === 6 && (
          <View>
            <RecordSection
              title="Letters sent to patient"
              action={
                <Button
                  label="+ Send document"
                  onPress={() => router.push(
                    `/(physio)/documents/compose?patientId=${patientId}` as any
                  )}
                  variant="secondary"
                  size="sm"
                />
              }
            >
              {letterList.length > 0 ? letterList.map((doc: any) => (
                <View key={doc.id} style={{ marginBottom: Spacing.sm }}>
                  {/* Read-only — physio's record of what they sent. Click-
              through to a letter detail screen can come post-launch. */}
                  <Card style={styles.docCard}>
                    <View style={styles.docRow}>
                      <View style={styles.docIcon}>
                        {doc.documentType === 'referral'
                          ? <Stethoscope size={20} color={Colors.p500} strokeWidth={1.5} />
                          : <Mail size={20} color={Colors.p500} strokeWidth={1.5} />
                        }
                      </View>
                      <View style={styles.docInfo}>
                        <Text style={styles.docName}>{doc.displayName}</Text>
                        <Text style={styles.docMeta}>
                          {doc.documentType === 'referral' ? 'Referral letter' : 'Custom letter'}
                          {' · '}
                          Sent {new Date(doc.createdAt).toLocaleDateString('en-NG', {
                            day: 'numeric', month: 'short', year: 'numeric',
                          })}
                        </Text>
                      </View>
                    </View>
                  </Card>
                </View>
              )) : (
                <Card style={styles.emptyCard}>
                  <Text style={styles.emptyText}>
                    No letters sent yet.{'\n'}
                    Click "+ Send document" to compose a referral or letter
                    with your practice branding applied.
                  </Text>
                </Card>
              )}
            </RecordSection>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },

  // Patient header
  patientHeader: { backgroundColor: Colors.n900 },
  phTop: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  phAvatar: {
    width: 48, height: 48,
    borderRadius: 24,
    backgroundColor: Colors.p700,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  phAvatarText: { color: Colors.white, fontWeight: FontWeight.bold, fontSize: FontSize.md },
  phInfo: { flex: 1 },
  phName: { color: Colors.white, fontSize: FontSize.md, fontWeight: FontWeight.bold },
  phMeta: { color: Colors.n400, fontSize: FontSize.xs, marginTop: 3 },
  phBadges: { gap: Spacing.xs },
  exportBtn: {
    width: 36, height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.n800,
  },

  // Quick stats
  quickStats: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: Colors.n800,
    paddingVertical: Spacing.sm,
  },
  statDivider: { width: 1, backgroundColor: Colors.n800 },

  // Tab bar
  tabBarContainer: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
    backgroundColor: Colors.background,
  },
  tabBar: {
    backgroundColor: Colors.white,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.n200,
    maxHeight: 50,
  },
  tabBarScrollContent: {
    paddingHorizontal: 4,
    alignItems: 'center',
    minWidth: '100%',
    justifyContent: 'space-between',
  },
  tab: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.full,
    flexShrink: 0,
    flexGrow: 1, // Allows tabs to expand and fill the entire pill evenly
    alignItems: 'center',
  },
  tabActive: { backgroundColor: Colors.p50, },
  tabText: { fontSize: FontSize.sm, color: Colors.n500, fontWeight: FontWeight.medium, textAlign: 'center' },
  tabTextActive: { color: Colors.p700, fontWeight: FontWeight.bold },

  // Tab content
  tabContent: { padding: Spacing.xxl, paddingBottom: 80 },

  // SOAP card
  soapCard: { padding: Spacing.lg, borderRadius: Radius.lg },
  soapHdr: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: Spacing.sm,
    marginBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.n100,
  },
  soapHdrTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.n800 },
  soapHdrRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  validateBtn: {
    backgroundColor: Colors.p500,
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  validateBtnText: { color: Colors.white, fontSize: FontSize.xs, fontWeight: FontWeight.bold },

  // List cards
  listCard: { padding: Spacing.lg, marginBottom: Spacing.sm },
  listCardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  listCardTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.n900 },
  listCardSub: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3 },
  listCardRight: { alignItems: 'flex-end', gap: Spacing.xs },
  listCardArrow: { color: Colors.n400, fontSize: FontSize.lg },

  // Goals
  goalList: { gap: Spacing.sm },
  goalCard: { padding: Spacing.md },
  goalRow: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
  goalDot: {
    width: 10, height: 10,
    borderRadius: 5,
    backgroundColor: Colors.p300,
    marginTop: 5,
    flexShrink: 0,
  },
  goalDotDone: { backgroundColor: Colors.success },
  goalInfo: { flex: 1 },
  goalText: { fontSize: FontSize.sm, color: Colors.n800, lineHeight: 20 },
  goalTarget: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3 },

  // Compliance
  complianceCard: { overflow: 'hidden' },
  complianceBig: {
    alignItems: 'center',
    padding: Spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: Colors.n100,
  },
  complianceBigNum: { fontSize: 48, fontWeight: FontWeight.bold },
  complianceBigLabel: { fontSize: FontSize.sm, color: Colors.n500, marginTop: Spacing.xs },
  complianceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.n50,
  },
  complianceExName: { width: 120, fontSize: FontSize.xs, color: Colors.n600 },
  complianceBar: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.n100,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  complianceFill: { height: '100%', borderRadius: Radius.full },
  compliancePct: {
    width: 36,
    fontSize: FontSize.xs,
    color: Colors.n600,
    fontWeight: FontWeight.semibold,
    textAlign: 'right',
  },

  // PROM score
  promScore: { fontSize: FontSize.xs, color: Colors.p700, fontWeight: FontWeight.semibold, marginTop: 3 },

  // Invoices
  invoiceCard: { padding: Spacing.lg, marginBottom: Spacing.sm },
  invoiceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  invoiceAmount: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n900 },
  invoiceDate: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3 },

  // Documents
  docCard: { padding: Spacing.md, marginBottom: Spacing.sm },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  docIcon: {},
  docInfo: { flex: 1 },
  docName: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.n900 },
  docMeta: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 2 },
  docArrow: { color: Colors.n400, fontSize: FontSize.lg },

  // Empty states
  emptyCard: { alignItems: 'center', padding: Spacing.xxl },
  emptyText: { fontSize: FontSize.sm, color: Colors.n400, textAlign: 'center' },
})
