import React, { useState, useEffect } from 'react'
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, TextInput, Alert,
    KeyboardAvoidingView, Platform, Switch, ActivityIndicator
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query'
import { Button } from '../../../src/components/ui/Button'
import { Card } from '../../../src/components/ui/Card'
import { SttButton } from '../../../src/components/ui/SttButton'
import {
    Colors, FontSize, FontWeight,
    Spacing, Radius, Shadow,
} from '../../../src/theme'
import { api } from '../../../src/api/client'
import { Clock, Lock, CalendarCheck } from 'lucide-react-native'

// ─── STT TEXT AREA ───────────────────────────────────────────
function SttArea({
    label, value, onChange,
    placeholder, minHeight = 90, context, required,
}: {
    label: string
    value: string
    onChange: (t: string) => void
    placeholder: string
    minHeight?: number
    context: string
    required?: boolean
}) {
    return (
        <View style={sa.wrap}>
            <View style={sa.header}>
                <Text style={sa.label}>
                    {label}{required && <Text style={sa.req}> *</Text>}
                </Text>
                <SttButton
                    compact
                    context={context}
                    onTranscript={t => onChange(value ? `${value} ${t}` : t)}
                />
            </View>
            <TextInput
                style={[sa.input, { minHeight }]}
                value={value}
                onChangeText={onChange}
                placeholder={placeholder}
                placeholderTextColor={Colors.n400}
                multiline
                textAlignVertical="top"
            />
        </View>
    )
}
const sa = StyleSheet.create({
    wrap: { gap: Spacing.xs },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    label: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.n600, textTransform: 'uppercase', letterSpacing: 0.5 },
    req: { color: Colors.danger },
    input: {
        borderWidth: 1.5,
        borderColor: Colors.n300,
        borderRadius: Radius.md,
        padding: Spacing.md,
        fontSize: FontSize.base,
        color: Colors.n900,
        backgroundColor: Colors.white,
        lineHeight: 22,
    },
})

// ─── SOAP SECTION HEADER ─────────────────────────────────────
function SoapHeader({ letter, title, color = Colors.n800 }: {
    letter: string; title: string; color?: string
}) {
    return (
        <View style={[ssh.wrap, { backgroundColor: color }]}>
            <View style={ssh.badge}>
                <Text style={ssh.badgeText}>{letter}</Text>
            </View>
            <Text style={ssh.title}>{title}</Text>
        </View>
    )
}
const ssh = StyleSheet.create({
    wrap: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, borderRadius: Radius.md, padding: Spacing.md },
    badge: {
        width: 28, height: 28,
        borderRadius: 14,
        backgroundColor: 'rgba(255,255,255,0.25)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    badgeText: { color: Colors.white, fontWeight: FontWeight.bold, fontSize: FontSize.base },
    title: { color: Colors.white, fontWeight: FontWeight.bold, fontSize: FontSize.sm, textTransform: 'uppercase', letterSpacing: 0.5 },
})

// ─── MAIN SCREEN ─────────────────────────────────────────────
export default function DailyNoteNew() {
    const { patientId, appointmentId, treatmentPlanId, editId } =
        useLocalSearchParams<{ patientId: string; appointmentId?: string; treatmentPlanId?: string; editId?: string }>()
    const isEditMode = !!editId

    // Step 1 — Detect today's confirmed appointment for this patient
    const { data: candidateAppointment } = useQuery({
        queryKey: ['candidate-appointment', patientId],
        queryFn: async () => {
            if (appointmentId) return null  // Already linked via URL
            const yesterday = new Date()
            yesterday.setHours(yesterday.getHours() - 24)
            const tomorrow = new Date()
            tomorrow.setHours(tomorrow.getHours() + 24)
            const res = await api.get('/physio/appointments', {
                params: {
                    patientId,
                    status: 'CONFIRMED',
                    from: yesterday.toISOString(),
                    to: tomorrow.toISOString(),
                },
            })
            const appts = Array.isArray(res.data) ? res.data : []
            // Pick the most recent one (sorted ascending by default)
            return appts.length > 0 ? appts[appts.length - 1] : null
        },
        enabled: !!patientId && !appointmentId && !isEditMode,
    })

    const { data: existingNote, isLoading: isLoadingNote } = useQuery({
        queryKey: ['note-detail', editId],
        queryFn: async () => (await api.get(`/physio/daily-notes/${editId}`)).data,
        enabled: isEditMode,
    })
    const queryClient = useQueryClient()

    // Step 2 — State for the user's choice
    const [linkToCandidate, setLinkToCandidate] = useState<boolean | null>(null)

    const [subjectiveUpdate, setSubjectiveUpdate] = useState('')
    const [treatmentAdministered, setTreatmentAdministered] = useState('')
    const [objectiveMeasurementsText, setObjectiveMeasurementsText] = useState('')
    const [responseToTreatment, setResponseToTreatment] = useState('')
    const [nextSessionPlan, setNextSessionPlan] = useState('')
    const [reassessmentDue, setReassessmentDue] = useState(false)
    const [sttUsed, setSttUsed] = useState(false)
    const [validationError, setValidationError] = useState<string | null>(null)

    // Effective appointmentId — from URL or from the user's choice
    const effectiveAppointmentId = appointmentId
        ?? (linkToCandidate === true ? candidateAppointment?.id : undefined)

    useEffect(() => {
        if (!existingNote) return
        setSubjectiveUpdate(existingNote.subjectiveUpdate ?? '')
        setTreatmentAdministered(existingNote.treatmentAdministered ?? '')
        setObjectiveMeasurementsText(
            existingNote.objectiveMeasurements?.notes
            ?? (typeof existingNote.objectiveMeasurements === 'string'
                ? existingNote.objectiveMeasurements
                : '')
        )
        setResponseToTreatment(existingNote.responseToTreatment ?? '')
        setNextSessionPlan(existingNote.nextSessionPlan ?? '')
        setReassessmentDue(existingNote.reassessmentDue ?? false)
    }, [existingNote])

    // Step 3 & Step 4 — Update mutation parameters & pass downstream response feedback
    const saveMutation = useMutation({
        mutationFn: async () => {
            const body = {
                patientId,
                appointmentId: effectiveAppointmentId,
                treatmentPlanId,
                subjectiveUpdate,
                treatmentAdministered,
                objectiveMeasurements: objectiveMeasurementsText
                    ? { notes: objectiveMeasurementsText }
                    : undefined,
                responseToTreatment,
                nextSessionPlan,
                reassessmentDue,
            }

            if (isEditMode) {
                return api.patch(`/physio/daily-notes/${editId}`, body)
            } else {
                return api.post('/physio/daily-notes', body)
            }
        },
        onSuccess: (response) => {
            queryClient.invalidateQueries({ queryKey: ['patient-notes', patientId] })
            queryClient.invalidateQueries({ queryKey: ['physio-appointments'] })
            if (isEditMode) {
                queryClient.invalidateQueries({ queryKey: ['note-detail', editId] })
            }

            const apptCompleted = response?.data?.appointmentCompleted
            if (apptCompleted) {
                if (Platform.OS === 'web') {
                    // Soft UI feedback for browser frames could go here
                    console.log('Linked appointment marked completed.')
                } else {
                    // Safe cross-platform fallback for native if needed
                }
            }
            router.back()
        },
        onError: (err: any) => {
            Alert.alert('Could not save', err?.response?.data?.message ?? 'Please try again')
        }
    })

    const onSave = () => {
        if (!treatmentAdministered.trim()) {
            setValidationError('Treatment administered is required')
            return
        }
        setValidationError(null)
        saveMutation.mutate()
    }

    if (isEditMode && isLoadingNote) {
        return (
            <SafeAreaView style={styles.safe}>
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <ActivityIndicator color={Colors.p500} size="large" />
                    <Text style={{ marginTop: Spacing.md, color: Colors.n500 }}>
                        Loading note...
                    </Text>
                </View>
            </SafeAreaView>
        )
    }

    return (
        <SafeAreaView style={styles.safe}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Text style={styles.backText}>← Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Session Note</Text>
                <TouchableOpacity onPress={onSave} style={styles.saveBtn} disabled={saveMutation.isPending}>
                    <Text style={styles.saveBtnText}>
                        {saveMutation.isPending ? 'Saving…' : 'Save'}
                    </Text>
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Today's date */}
                    <View style={styles.dateBanner}>
                        <Text style={styles.dateText}>
                            {new Date().toLocaleDateString('en-NG', {
                                weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
                            })}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Clock size={12} color={Colors.n500} />
                            <Text style={styles.dateHint}>
                                Editable for 24 hours after saving
                            </Text>
                        </View>
                    </View>

                    {/* Step 5 — Render the context/prompt banners */}
                    {/* Case 1: appointmentId already in URL — show fixed context */}
                    {appointmentId && (
                        <View style={styles.linkedBanner}>
                            <View style={styles.linkedBannerRow}>
                                <CalendarCheck size={18} color={Colors.p700} strokeWidth={2} />
                                <Text style={styles.linkedBannerText}>
                                    Saving this note will complete the linked appointment.
                                </Text>
                            </View>
                        </View>
                    )}

                    {/* Case 2: candidate appointment detected — prompt user */}
                    {!appointmentId && candidateAppointment && linkToCandidate === null && (
                        <View style={styles.promptBanner}>
                            <Text style={styles.promptTitle}>
                                Is this note for your{' '}
                                {new Date(candidateAppointment.confirmedDatetime).toLocaleTimeString('en-NG', {
                                    hour: 'numeric',
                                    minute: '2-digit',
                                })}{' '}
                                appointment?
                            </Text>
                            <Text style={styles.promptSub}>
                                Linking will mark that appointment as completed when you save.
                            </Text>
                            <View style={styles.promptActions}>
                                <TouchableOpacity
                                    style={[styles.promptBtn, styles.promptBtnPrimary]}
                                    onPress={() => setLinkToCandidate(true)}
                                >
                                    <Text style={styles.promptBtnTextPrimary}>Yes, link it</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.promptBtn}
                                    onPress={() => setLinkToCandidate(false)}
                                >
                                    <Text style={styles.promptBtnText}>No, standalone note</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}

                    {/* Case 3: user chose to link */}
                    {!appointmentId && linkToCandidate === true && candidateAppointment && (
                        <View style={styles.linkedBanner}>
                            <View style={styles.linkedBannerRow}>
                                <CalendarCheck size={18} color={Colors.p700} strokeWidth={2} />
                                <Text style={styles.linkedBannerText}>
                                    Will complete the {new Date(candidateAppointment.confirmedDatetime).toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' })} appointment on save.
                                </Text>
                                <TouchableOpacity onPress={() => setLinkToCandidate(false)}>
                                    <Text style={styles.linkedBannerUndo}>Undo</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}

                    {/* S — Subjective */}
                    <View style={styles.soapBlock}>
                        <SoapHeader letter="S" title="Subjective — Patient Report" color={Colors.p800} />
                        <SttArea
                            label="How is the patient today? (patient's words)"
                            value={subjectiveUpdate}
                            onChange={text => { setSubjectiveUpdate(text); setSttUsed(true) }}
                            placeholder={`"My waist is a little better today but still stiff in the morning"\n\nRecord the patient's description of progress, new symptoms, or changes since last session...`}
                            minHeight={110}
                            context="daily_note_subjective"
                        />
                    </View>

                    {/* O — Objective */}
                    <View style={styles.soapBlock}>
                        <SoapHeader letter="O" title="Objective — Clinical Findings" color={Colors.n700} />
                        <SttArea
                            label="Objective measurements and observations *"
                            value={objectiveMeasurementsText}
                            onChange={text => { setObjectiveMeasurementsText(text); setSttUsed(true) }}
                            placeholder="ROM measurements, NRS pain score today, posture, gait observation, muscle power changes, special test results, vital signs if relevant..."
                            minHeight={110}
                            context="daily_note_objective"
                        />
                    </View>

                    {/* A — Assessment / Treatment */}
                    <View style={styles.soapBlock}>
                        <SoapHeader letter="A" title="Assessment — Treatment Administered" color={Colors.n600} />
                        <SttArea
                            label="Treatment administered this session *"
                            value={treatmentAdministered}
                            onChange={text => { setTreatmentAdministered(text); setSttUsed(true) }}
                            placeholder="Manual therapy: joint mobilisation L4/5 grade IV × 3 sets\nExercise therapy: lumbar stabilisation circuit × 2 rounds\nPatient education: postural correction for sitting at desk\nHeat therapy: 15 min hot pack to lumbar..."
                            minHeight={130}
                            context="daily_note_treatment"
                            required
                        />
                    </View>

                    {/* R — Response */}
                    <View style={styles.soapBlock}>
                        <SoapHeader letter="R" title="Response to Treatment" color={Colors.n600} />
                        <SttArea
                            label="Patient's response during and after treatment"
                            value={responseToTreatment}
                            onChange={text => { setResponseToTreatment(text); setSttUsed(true) }}
                            placeholder="Patient reported immediate relief of pain from 7/10 to 4/10 following manual therapy. Able to perform all exercises correctly with good technique. Tolerated treatment well. No adverse reactions..."
                            minHeight={100}
                            context="daily_note_response"
                        />
                    </View>

                    {/* P — Plan */}
                    <View style={styles.soapBlock}>
                        <SoapHeader letter="P" title="Plan — Next Session" color={Colors.n600} />
                        <SttArea
                            label="Plan for next session"
                            value={nextSessionPlan}
                            onChange={text => { setNextSessionPlan(text); setSttUsed(true) }}
                            placeholder="Progress to grade V mobilisation if tolerates. Add side plank exercise to home program. Review lumbar ROM. Consider reassessment if no improvement by next visit..."
                            minHeight={100}
                            context="daily_note_plan"
                        />
                    </View>

                    {/* Reassessment due toggle */}
                    <View style={styles.toggleRow}>
                        <View style={styles.toggleInfo}>
                            <Text style={styles.toggleTitle}>Reassessment due</Text>
                            <Text style={styles.toggleSub}>
                                Flag this patient for a formal reassessment at the next session.
                                An alert will appear in your attention tray.
                            </Text>
                        </View>
                        <Switch
                            value={reassessmentDue}
                            onValueChange={setReassessmentDue}
                            trackColor={{ false: Colors.n200, true: Colors.p500 }}
                            thumbColor={Colors.white}
                        />
                    </View>

                    {/* Quick reference */}
                    <Card style={styles.quickRef}>
                        <Text style={styles.quickRefTitle}>Quick reference — MRC grades</Text>
                        <Text style={styles.quickRefText}>
                            0 = No contraction · 1 = Flicker · 2 = Gravity eliminated{'\n'}
                            3 = Against gravity · 4 = Against resistance (reduced) · 5 = Normal
                        </Text>
                        <Text style={[styles.quickRefTitle, { marginTop: Spacing.md }]}>NRS scale</Text>
                        <Text style={styles.quickRefText}>
                            0 = No pain · 1–3 = Mild · 4–6 = Moderate · 7–10 = Severe
                        </Text>
                        <Text style={[styles.quickRefTitle, { marginTop: Spacing.md }]}>End feels</Text>
                        <Text style={styles.quickRefText}>
                            Soft = muscle / ligament · Firm = capsule · Hard = bone · Empty = pain stops movement
                        </Text>
                    </Card>

                    {/* Save button */}
                    <Button
                        label="Save session note"
                        onPress={onSave}
                        loading={saveMutation.isPending}
                        size="lg"
                        style={{ marginTop: Spacing.md, marginHorizontal: Spacing.xl }}
                    />

                    {validationError && (
                        <Text style={styles.validationError}>{validationError}</Text>
                    )}

                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 4, paddingHorizontal: Spacing.xxl, paddingBottom: Spacing.xxl, marginTop: Spacing.sm }}>
                        <Lock size={12} color={Colors.n400} style={{ marginTop: 2 }} />
                        <Text style={[styles.lockNote, { paddingHorizontal: 0, paddingBottom: 0, marginTop: 0, flex: 1 }]}>
                            This note will lock 24 hours after saving.
                            After that, changes are recorded as amendments with timestamp and reason.
                        </Text>
                    </View>

                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}

// Step 6 — Integrated stylesheet layout properties
const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.background },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: Colors.n900,
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md,
    },
    backBtn: { paddingRight: Spacing.md },
    backText: { color: Colors.n400, fontSize: FontSize.sm },
    headerTitle: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.white },
    saveBtn: {
        backgroundColor: Colors.p500,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.xs,
        borderRadius: Radius.full,
    },
    saveBtnText: { color: Colors.white, fontSize: FontSize.sm, fontWeight: FontWeight.bold },

    scroll: { flexGrow: 1, paddingBottom: 60 },

    dateBanner: {
        backgroundColor: Colors.n800,
        paddingHorizontal: Spacing.xxl,
        paddingVertical: Spacing.md,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    dateText: { fontSize: FontSize.sm, color: Colors.white, fontWeight: FontWeight.semibold },
    dateHint: { fontSize: FontSize.xs, color: Colors.n500 },

    soapBlock: { padding: Spacing.xl, gap: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.n100 },

    toggleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: Spacing.xl,
        backgroundColor: Colors.white,
        borderBottomWidth: 1,
        borderBottomColor: Colors.n100,
        gap: Spacing.xl,
    },
    toggleInfo: { flex: 1 },
    toggleTitle: { fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.n900 },
    toggleSub: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3, lineHeight: 18 },

    quickRef: {
        margin: Spacing.xl,
        backgroundColor: Colors.n50,
        borderColor: Colors.n200,
    },
    quickRefTitle: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.n700, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
    quickRefText: { fontSize: FontSize.xs, color: Colors.n500, lineHeight: 20 },

    lockNote: {
        fontSize: FontSize.xs,
        color: Colors.n400,
        lineHeight: 18,
    },

    validationError: {
        color: Colors.danger,
        fontSize: FontSize.sm,
        fontWeight: FontWeight.semibold,
        marginVertical: Spacing.sm,
        textAlign: 'center',
    },

    linkedBanner: {
        backgroundColor: Colors.p50,
        borderLeftWidth: 4,
        borderLeftColor: Colors.p500,
        borderRadius: Radius.md,
        padding: Spacing.md,
        marginHorizontal: Spacing.xl,
        marginTop: Spacing.xl,
        marginBottom: Spacing.xs,
    },
    linkedBannerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
    },
    linkedBannerText: {
        flex: 1,
        fontSize: FontSize.sm,
        color: Colors.p800,
        fontWeight: FontWeight.medium,
    },
    linkedBannerUndo: {
        fontSize: FontSize.xs,
        color: Colors.p700,
        fontWeight: FontWeight.bold,
        textDecorationLine: 'underline',
    },
    promptBanner: {
        backgroundColor: '#FEF3C7',
        borderLeftWidth: 4,
        borderLeftColor: '#F59E0B',
        borderRadius: Radius.md,
        padding: Spacing.lg,
        marginHorizontal: Spacing.xl,
        marginTop: Spacing.xl,
        marginBottom: Spacing.xs,
        gap: Spacing.sm,
    },
    promptTitle: {
        fontSize: FontSize.base,
        fontWeight: FontWeight.bold,
        color: '#92400E',
    },
    promptSub: {
        fontSize: FontSize.xs,
        color: '#78350F',
        lineHeight: 18,
    },
    promptActions: {
        flexDirection: 'row',
        gap: Spacing.sm,
        marginTop: Spacing.sm,
    },
    promptBtn: {
        flex: 1,
        paddingVertical: Spacing.sm,
        borderRadius: Radius.md,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: Colors.n300,
        backgroundColor: Colors.white,
    },
    promptBtnPrimary: {
        backgroundColor: Colors.p500,
        borderColor: Colors.p500,
    },
    promptBtnText: {
        fontSize: FontSize.sm,
        color: Colors.n700,
        fontWeight: FontWeight.semibold,
    },
    promptBtnTextPrimary: {
        color: Colors.white,
        fontWeight: FontWeight.bold,
        fontSize: FontSize.sm,
    },
})