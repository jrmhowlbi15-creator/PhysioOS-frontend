import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { router } from 'expo-router'
import { AlertTriangle, ArrowUp, ArrowDown } from 'lucide-react-native'
import { Card } from '../ui/Card'
import { Badge } from '../ui/Badge'
import { Colors, FontSize, FontWeight, Spacing, Radius } from '../../theme'

export interface PatientCardData {
  id: string
  fullName: string
  chiefComplaint: string | null
  clinicalUnit: string | null
  lastSessionDate: string | null
  compliancePercent: number | null
  pendingProms: number
  hasActiveRedFlag: boolean
  hasUnvalidatedSubjective: boolean
  // Optional extended fields to support the new rich UI
  gender?: string
  age?: number
  displayId?: string
  hmo?: string
  sessionsCompleted?: number
  sessionsPlanned?: number
  psfsStart?: number
  psfsCurrent?: number
  dashStart?: number
  dashCurrent?: number
  status?: string
  nextReviewDate?: string
  patientNumber?: string
  preAssessment?: any
  patientDetails?: any
}

export function PatientCard({ patient }: { patient: PatientCardData }) {
  const compliance = patient.compliancePercent ?? 0

  const initials = patient.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
  
  // Extract data without falling back to placeholders
  const gender = patient.gender || patient.preAssessment?.gender || patient.patientDetails?.gender
  const age = patient.age || patient.preAssessment?.age || patient.patientDetails?.age

  // Generate PT-0001 pattern if patientNumber is not provided
  const getPatientNumber = (id: string) => {
    let hash = 0
    for (let i = 0; i < id.length; i++) {
      hash = (hash << 5) - hash + id.charCodeAt(i)
      hash |= 0 
    }
    const num = String(Math.abs(hash) % 10000).padStart(4, '0')
    return `PT-${num}`
  }
  const displayId = patient.patientNumber || patient.displayId || getPatientNumber(patient.id)
  

  const sessions = patient.sessionsCompleted != null && patient.sessionsPlanned != null
    ? `${patient.sessionsCompleted} of ${patient.sessionsPlanned} planned`
    : null

  const demoParts = [
    gender,
    age ? `${age}y` : null,
  ].filter(Boolean)

  // Decide status based on properties
  let statusText = patient.status || 'Active'
  let statusVariant: 'success' | 'warning' | 'info' | 'danger' = 'success'
  if (patient.hasUnvalidatedSubjective || statusText.toLowerCase().includes('follow-up')) {
    statusText = patient.status || 'Follow-up'
    statusVariant = 'warning'
  }

  const renderGridRow = (label: string, value: React.ReactNode) => (
    <View style={styles.gridRow}>
      <Text style={styles.gridLabel}>{label}</Text>
      <View style={styles.gridValue}>
        {typeof value === 'string' ? <Text style={styles.gridValueText}>{value}</Text> : value}
      </View>
    </View>
  )

  const renderScore = (start?: number, current?: number) => {
    if (start == null || current == null) return <Text style={styles.gridValueText}>--</Text>
    const isImproving = current > start
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Text style={[styles.gridValueText, { color: Colors.success, fontWeight: 'bold' }]}>
          {start} → {current}
        </Text>
        {isImproving ? (
          <ArrowUp size={14} color={Colors.success} strokeWidth={2.5} />
        ) : (
          <ArrowDown size={14} color={Colors.warning} strokeWidth={2.5} />
        )}
        <Text style={[styles.gridValueText, { color: Colors.success, fontSize: FontSize.xs }]}>
          {isImproving ? 'improving' : 'declining'}
        </Text>
      </View>
    )
  }

  return (
    <Card style={styles.card}>
      {patient.hasActiveRedFlag && (
        <View style={styles.redFlagBanner}>
          <AlertTriangle size={14} color={Colors.danger} strokeWidth={2} />
          <Text style={styles.redFlagText}>Red flag — review immediately</Text>
        </View>
      )}

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.nameArea}>
            <Text style={styles.patientName}>{patient.fullName}</Text>
            <Text style={styles.demographics}>
              {demoParts.length > 0 ? demoParts.join(' · ') + ' · ' : ''}
              <Text style={styles.displayId}>{displayId}</Text>
            </Text>
          </View>
        </View>
        <Badge label={statusText} variant={statusVariant} />
      </View>

      {/* Info Grid */}
      <View style={styles.grid}>
        {patient.chiefComplaint ? renderGridRow('Diagnosis', patient.chiefComplaint) : null}
        
        {patient.hmo ? renderGridRow('HMO', <Text style={{ color: Colors.info, fontWeight: FontWeight.semibold }}>{patient.hmo}</Text>) :
         patient.clinicalUnit ? renderGridRow('Clinical unit', patient.clinicalUnit) : null}
        
        {sessions ? renderGridRow('Sessions', sessions) : null}
        
        {/* Hide PROM block for now as requested */}
        {/* {patient.dashStart != null || patient.dashCurrent != null ? ( ... ) : ( ... )} */}
        
        {patient.nextReviewDate ? (
          renderGridRow('Next review', <Text style={{ color: Colors.warning, fontWeight: FontWeight.bold }}>{patient.nextReviewDate}</Text>)
        ) : (
          patient.lastSessionDate ? renderGridRow('Last seen', patient.lastSessionDate) : null
        )}
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={statusText === 'Follow-up' ? styles.btnOutlineWarning : styles.btnPrimary}
          onPress={() => router.push(`/(physio)/patient/${patient.id}` as any)}
        >
          <Text style={statusText === 'Follow-up' ? styles.btnOutlineWarningText : styles.btnPrimaryText}>
            {statusText === 'Follow-up' ? 'Schedule follow-up' : '+ Add session note'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.btnGhost}
          onPress={() => router.push(`/(physio)/patient/${patient.id}` as any)}
        >
          <Text style={styles.btnGhostText}>View profile</Text>
        </TouchableOpacity>
      </View>

      {/* Home Program Tracker */}
      {patient.compliancePercent !== null && (
        <View style={styles.complianceRow}>
          <Text style={styles.complianceLabel}>Home program</Text>
          <View style={styles.complianceBar}>
            <View style={[
              styles.complianceFill,
              {
                width: `${compliance}%`,
                backgroundColor: compliance >= 70
                  ? Colors.p500
                  : compliance >= 40
                    ? Colors.warning
                    : Colors.danger,
              } as any,
            ]} />
          </View>
          <Text style={styles.compliancePct}>{compliance}%</Text>
        </View>
      )}
    </Card>
  )
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.xl,
    backgroundColor: Colors.white,
    borderColor: Colors.n200,
    borderWidth: 1,
    borderRadius: Radius.lg,
  },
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
  
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.xl,
  },
  headerLeft: {
    flexDirection: 'row',
    gap: Spacing.md,
    flex: 1,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.p50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Colors.p800,
    fontWeight: FontWeight.bold,
    fontSize: FontSize.lg,
  },
  nameArea: {
    flex: 1,
    justifyContent: 'center',
  },
  patientName: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.n900,
    marginBottom: 4,
  },
  demographics: {
    fontSize: FontSize.sm,
    color: Colors.n500,
  },
  displayId: {
    color: Colors.p600,
    fontWeight: FontWeight.medium,
  },
  
  grid: {
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  gridLabel: {
    fontSize: FontSize.sm,
    color: Colors.n500,
    flex: 1,
  },
  gridValue: {
    flex: 2,
    alignItems: 'flex-end',
  },
  gridValueText: {
    fontSize: FontSize.sm,
    color: Colors.n800,
    fontWeight: FontWeight.medium,
  },
  
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  btnPrimary: {
    flex: 2,
    backgroundColor: Colors.p500,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  btnPrimaryText: {
    color: Colors.white,
    fontWeight: FontWeight.bold,
    fontSize: FontSize.sm,
  },
  btnOutlineWarning: {
    flex: 2,
    backgroundColor: Colors.warningBg,
    borderColor: Colors.warning,
    borderWidth: 1,
    paddingVertical: Spacing.md - 1, // account for border
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  btnOutlineWarningText: {
    color: Colors.warning,
    fontWeight: FontWeight.bold,
    fontSize: FontSize.sm,
  },
  btnGhost: {
    flex: 1,
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  btnGhostText: {
    color: Colors.n600,
    fontWeight: FontWeight.medium,
    fontSize: FontSize.sm,
  },

  complianceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.n100,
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
})
