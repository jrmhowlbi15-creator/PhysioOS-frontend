import React, { useState } from 'react'
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, Send, AlertCircle, CheckCircle } from 'lucide-react-native'
import { api } from '../../../../src/api/client'
import { Card } from '../../../../src/components/ui/Card'
import { Input } from '../../../../src/components/ui/Input'
import { Button } from '../../../../src/components/ui/Button'
import { BackButton } from '../../../../src/components/ui/BackButton'
import { LetterPreviewModal } from '../../../../src/components/ui/LetterPreviewModal'
import {
    Colors, FontSize, FontWeight, Spacing, Radius,
} from '../../../../src/theme'

// ─── URGENCY OPTIONS ──────────────────────────────────────────
const URGENCY_OPTIONS = [
    { value: 'routine', label: 'Routine', color: '#1E40AF', bg: '#DBEAFE' },
    { value: 'urgent', label: 'Urgent', color: '#92400E', bg: '#FEF3C7' },
    { value: 'emergency', label: 'Emergency', color: '#991B1B', bg: '#FEE2E2' },
] as const

type Urgency = typeof URGENCY_OPTIONS[number]['value']

// ─── MAIN SCREEN ──────────────────────────────────────────────
export default function ReferralLetterCompose() {
    const { patientId } = useLocalSearchParams<{ patientId: string }>()
    const queryClient = useQueryClient()

    // Fetch patient so we can show their name in the form
    const { data: patient } = useQuery({
        queryKey: ['patient-record', patientId],
        queryFn: async () =>
            (await api.get(`/physio/patients/${patientId}`)).data,
        enabled: !!patientId,
    })

    // ─── Form state ───────────────────────────────────────────
    const [referToName, setReferToName] = useState('')
    const [referToTitle, setReferToTitle] = useState('')
    const [referToFacility, setReferToFacility] = useState('')
    const [reasonForReferral, setReasonForReferral] = useState('')
    const [clinicalFindings, setClinicalFindings] = useState('')
    const [treatmentToDate, setTreatmentToDate] = useState('')
    const [requestedAction, setRequestedAction] = useState('')
    const [urgency, setUrgency] = useState<Urgency>('routine')

    // Validation + preview state
    const [validationError, setValidationError] = useState<string | null>(null)
    const [previewOpen, setPreviewOpen] = useState(false)

    // ─── Build payload from current state ─────────────────────
    const buildPayload = () => ({
        patientId,
        template: 'referral' as const,
        data: {
            referToName: referToName.trim(),
            referToTitle: referToTitle.trim() || null,
            referToFacility: referToFacility.trim() || null,
            reasonForReferral: reasonForReferral.trim(),
            clinicalFindings: clinicalFindings.trim(),
            treatmentToDate: treatmentToDate.trim() || null,
            requestedAction: requestedAction.trim() || null,
            urgency,
        },
    })

    const validate = (): string | null => {
        if (!referToName.trim()) return 'Please enter the recipient name (who you are referring to).'
        if (!reasonForReferral.trim()) return 'Please describe the reason for referral.'
        if (!clinicalFindings.trim()) return 'Please summarise your clinical findings.'
        return null
    }

    // ─── Preview action ───────────────────────────────────────
    const onPreview = () => {
        const err = validate()
        if (err) {
            setValidationError(err)
            return
        }
        setValidationError(null)
        setPreviewOpen(true)
    }

    // ─── Send mutation ────────────────────────────────────────
    const sendMutation = useMutation({
        mutationFn: async () => api.post('/physio/letters', buildPayload()),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patient-letters', patientId] })
            queryClient.invalidateQueries({ queryKey: ['patient-documents', patientId] })
            router.replace({
                pathname: '/(physio)/documents/sent-success' as any,
                params: { patientId, template: 'referral' },
            })
        },
        onError: (err: any) => {
            setValidationError(
                err?.response?.data?.message ?? 'Could not send the letter. Please try again.'
            )
        },
    })

    const onSend = () => {
        const err = validate()
        if (err) {
            setValidationError(err)
            return
        }
        setValidationError(null)
        sendMutation.mutate()
    }

    return (
        <SafeAreaView style={styles.safe}>
            {/* Header */}
            <View style={styles.header}>
                <BackButton color={Colors.p400} />
                <View style={styles.headerCenter}>
                    <Text style={styles.headerTitle}>Referral letter</Text>
                    {patient?.profile?.fullName && (
                        <Text style={styles.headerSubtitle}>
                            For {patient.profile.fullName}
                        </Text>
                    )}
                </View>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>

                {/* Recipient section */}
                <Section title="Recipient">
                    <Input
                        label="Recipient name *"
                        value={referToName}
                        onChangeText={setReferToName}
                        placeholder="e.g. Dr. Adebayo Okonkwo"
                    />
                    <Input
                        label="Title or specialty"
                        value={referToTitle}
                        onChangeText={setReferToTitle}
                        placeholder="e.g. Consultant Orthopaedic Surgeon"
                    />
                    <Input
                        label="Facility or hospital"
                        value={referToFacility}
                        onChangeText={setReferToFacility}
                        placeholder="e.g. Lagos University Teaching Hospital"
                    />
                </Section>

                {/* Urgency section */}
                <Section title="Urgency">
                    <View style={styles.urgencyRow}>
                        {URGENCY_OPTIONS.map(opt => {
                            const selected = urgency === opt.value
                            return (
                                <TouchableOpacity
                                    key={opt.value}
                                    onPress={() => setUrgency(opt.value)}
                                    style={[
                                        styles.urgencyBtn,
                                        selected && {
                                            backgroundColor: opt.bg,
                                            borderColor: opt.color,
                                        },
                                    ]}
                                >
                                    <Text style={[
                                        styles.urgencyText,
                                        selected && { color: opt.color, fontWeight: FontWeight.bold },
                                    ]}>
                                        {opt.label}
                                    </Text>
                                </TouchableOpacity>
                            )
                        })}
                    </View>
                </Section>

                {/* Clinical content */}
                <Section title="Clinical content">
                    <Input
                        label="Reason for referral *"
                        value={reasonForReferral}
                        onChangeText={setReasonForReferral}
                        placeholder="Why are you referring this patient?"
                        multiline
                        style={{ minHeight: 80 }}
                    />
                    <Input
                        label="Clinical findings *"
                        value={clinicalFindings}
                        onChangeText={setClinicalFindings}
                        placeholder="Summary of your assessment and key findings"
                        multiline
                        style={{ minHeight: 120 }}
                    />
                    <Input
                        label="Treatment provided to date"
                        value={treatmentToDate}
                        onChangeText={setTreatmentToDate}
                        placeholder="What has been tried so far (optional)"
                        multiline
                        style={{ minHeight: 80 }}
                    />
                    <Input
                        label="Requested action"
                        value={requestedAction}
                        onChangeText={setRequestedAction}
                        placeholder="What are you asking the recipient to do? (optional)"
                        multiline
                        style={{ minHeight: 60 }}
                    />
                </Section>

                {/* Validation error */}
                {validationError && (
                    <View style={styles.errorBox}>
                        <AlertCircle size={16} color={Colors.danger} strokeWidth={2} />
                        <Text style={styles.errorText}>{validationError}</Text>
                    </View>
                )}

                {/* Action buttons */}
                <View style={styles.actions}>
                    <Button
                        label="Preview"
                        onPress={onPreview}
                        variant="secondary"
                        size="lg"
                        icon={<Eye size={18} color={Colors.p500} strokeWidth={2} />}
                        style={{ flex: 1 }}
                    />
                    <Button
                        label={sendMutation.isPending ? 'Sending…' : 'Send to patient'}
                        onPress={onSend}
                        loading={sendMutation.isPending}
                        size="lg"
                        icon={<Send size={18} color={Colors.white} strokeWidth={2} />}
                        style={{ flex: 1 }}
                    />
                </View>

                <Text style={styles.disclaimer}>
                    The patient will receive an email notification and the document
                    will appear in their PhysioData inbox.
                </Text>
            </ScrollView>

            {/* Preview modal */}
            <LetterPreviewModal
                visible={previewOpen}
                onClose={() => setPreviewOpen(false)}
                payload={previewOpen ? buildPayload() : null}
            />
        </SafeAreaView>
    )
}

// ─── SECTION WRAPPER ──────────────────────────────────────────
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
    card: { padding: Spacing.lg, gap: Spacing.md },
})

// ─── STYLES ───────────────────────────────────────────────────
const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.background },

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
        maxWidth: 800,
        width: '100%',
        alignSelf: 'center' as any,
        paddingBottom: 80,
    },

    urgencyRow: {
        flexDirection: 'row',
        gap: Spacing.sm,
    },
    urgencyBtn: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: Spacing.md,
        borderRadius: Radius.md,
        borderWidth: 1.5,
        borderColor: Colors.n200,
        backgroundColor: Colors.white,
    },
    urgencyText: {
        fontSize: FontSize.sm,
        color: Colors.n700,
        fontWeight: FontWeight.medium,
    },

    errorBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        backgroundColor: Colors.dangerBg ?? '#FEE2E2',
        borderRadius: Radius.md,
        padding: Spacing.md,
        marginBottom: Spacing.md,
    },
    errorText: {
        flex: 1,
        fontSize: FontSize.sm,
        color: Colors.danger,
        fontWeight: FontWeight.semibold,
    },

    actions: {
        flexDirection: 'row',
        gap: Spacing.md,
        marginTop: Spacing.md,
    },

    disclaimer: {
        fontSize: FontSize.xs,
        color: Colors.n500,
        textAlign: 'center',
        marginTop: Spacing.md,
        lineHeight: 18,
    },
})