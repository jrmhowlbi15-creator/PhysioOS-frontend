import React, { useState } from 'react'
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, TextInput, Alert,
    KeyboardAvoidingView, Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../../src/components/ui/Button'
import { Card } from '../../../src/components/ui/Card'
import { Badge } from '../../../src/components/ui/Badge'
import { SttButton } from '../../../src/components/ui/SttButton'
import {
    Colors, FontSize, FontWeight,
    Spacing, Radius, Shadow,
} from '../../../src/theme'
import { api } from '../../../src/api/client'
import {
    Bone, Brain, Activity, Baby, User, Hospital,
    Ruler, MessageCircle, Thermometer, Clipboard,
    Shield, Target, ChevronUp, ChevronDown, CheckCircle, Check, ArrowLeft, AlertTriangle, AlertCircle, Building
} from 'lucide-react-native'
import {
    BODY_REGIONS, SYMPTOM_CHARACTER, AGGRAVATING, EASING,
    ONSET_TYPES, DURATION_CATEGORIES, RED_FLAG_KEYS,
} from '../../../src/lib/clinicalConstants'
import { Input } from '../../../src/components/ui/Input'

// ─── CLINICAL UNITS ──────────────────────────────────────────
const CLINICAL_UNITS = [
    { value: 'ORTHOPAEDIC', label: 'Orthopaedic / MSK', icon: Bone },
    { value: 'NEUROLOGICAL', label: 'Neurological', icon: Brain },
    { value: 'CARDIOPULMONARY', label: 'Cardiopulmonary', icon: Activity },
    { value: 'PAEDIATRIC', label: 'Paediatric', icon: Baby },
    { value: 'GERIATRIC', label: 'Geriatric', icon: User },
]

const RED_FLAG_LABELS: Record<string, string> = {
    weightLoss: 'Unexplained significant weight loss',
    fever: 'Fever or local redness / heat over the area',
    cancerHistory: 'History of cancer of any kind',
    constantPain: 'Constant pain that never fully goes away at rest',
    saddleAnaesthesia: 'Saddle anaesthesia / numbness in groin or inner thighs',
    bladderBowel: 'Difficulty controlling bladder or bowel',
    significantTrauma: 'Significant trauma: fall, RTA, or serious injury',
    anticoagulants: 'Long-term anticoagulants or steroid tablets',
}

// ─── HELPER — label row ───────────────────────────────────────
function FieldLabel({ text, isEdited }: { text: string; isEdited?: boolean }) {
    return (
        <View style={fl.container}>
            <Text style={fl.text}>{text}</Text>
            {isEdited && <Text style={styles.editedHint}>● Edited</Text>}
        </View>
    )
}
const fl = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        marginBottom: Spacing.xs,
        marginTop: Spacing.md,
    },
    text: {
        fontSize: FontSize.xs,
        fontWeight: '700',
        color: Colors.n600,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
})

// ─── HELPER — SOAP read-only row ──────────────────────────────
function ReadRow({
    label, value, flag,
}: { label: string; value?: string | null; flag?: boolean }) {
    if (!value) return null
    return (
        <View style={rr.row}>
            <Text style={rr.label}>{label}</Text>
            <Text style={[rr.value, flag && rr.flagValue]}>{value}</Text>
        </View>
    )
}
const rr = StyleSheet.create({
    row: {
        flexDirection: 'row',
        paddingVertical: Spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: Colors.n100,
        gap: Spacing.md,
    },
    label: {
        width: 140,
        fontSize: FontSize.xs,
        color: Colors.n500,
        fontWeight: FontWeight.medium,
        paddingTop: 2,
        flexShrink: 0,
    },
    value: { flex: 1, fontSize: FontSize.sm, color: Colors.n800, lineHeight: 20 },
    flagValue: { color: Colors.danger, fontWeight: FontWeight.bold },
})

// ─── HELPER — MULTI-CHIP PICKER ──────────────────────────────
function MultiChipPicker({
    label, options, selected, onToggle, isEdited,
}: {
    label: string
    options: readonly string[]
    selected: string[]
    onToggle: (value: string) => void
    isEdited?: boolean
}) {
    return (
        <View style={{ marginBottom: Spacing.md }}>
            <FieldLabel text={label} isEdited={isEdited} />
            <View style={styles.chipRow}>
                {options.map(opt => {
                    const isSelected = selected.includes(opt)
                    return (
                        <TouchableOpacity
                            key={opt}
                            style={[styles.chip, isSelected && styles.chipSelected]}
                            onPress={() => onToggle(opt)}
                        >
                            <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                                {opt}
                            </Text>
                        </TouchableOpacity>
                    )
                })}
            </View>
        </View>
    )
}

const toggleInArray = (arr: string[], value: string): string[] => {
    return arr.includes(value) ? arr.filter(x => x !== value) : [...arr, value]
}

// ─── HELPER — chip list (read-only) ──────────────────────────
function ChipList({ items }: { items?: string[] }) {
    if (!items || items.length === 0) return null
    return (
        <View style={cl.wrap}>
            {items.map((item, i) => (
                <View key={i} style={cl.chip}>
                    <Text style={cl.chipText}>{item}</Text>
                </View>
            ))}
        </View>
    )
}
const cl = StyleSheet.create({
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.xs },
    chip: {
        backgroundColor: Colors.n100,
        borderRadius: Radius.full,
        paddingHorizontal: Spacing.md,
        paddingVertical: 3,
    },
    chipText: { fontSize: FontSize.xs, color: Colors.n700, fontWeight: FontWeight.medium },
} )

// ─── HELPER — section block ───────────────────────────────────
function Section({
    title, icon: Icon, children, defaultOpen = true,
}: {
    title: string
    icon: any
    children: React.ReactNode
    defaultOpen?: boolean
}) {
    const [open, setOpen] = useState(defaultOpen)
    return (
        <View style={sec.wrap}>
            <TouchableOpacity
                style={sec.header}
                onPress={() => setOpen(o => !o)}
                activeOpacity={0.8}
            >
                <Icon size={18} color={Colors.white} />
                <Text style={sec.title}>{title}</Text>
                {open ? <ChevronUp size={16} color={Colors.n400} /> : <ChevronDown size={16} color={Colors.n400} />}
            </TouchableOpacity>
            {open && <View style={sec.body}>{children}</View>}
        </View>
    )
}
const sec = StyleSheet.create({
    wrap: { marginBottom: Spacing.md },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        backgroundColor: Colors.n800,
        padding: Spacing.md,
        borderRadius: Radius.md,
    },
    title: {
        flex: 1,
        color: Colors.white,
        fontWeight: FontWeight.bold,
        fontSize: FontSize.sm,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    body: {
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderColor: Colors.n200,
        borderTopWidth: 0,
        borderBottomLeftRadius: Radius.md,
        borderBottomRightRadius: Radius.md,
        padding: Spacing.lg,
    },
})

// ─── MAIN SCREEN ─────────────────────────────────────────────
export default function ValidateSubjective() {
    const { id, patientId } =
        useLocalSearchParams<{ id: string; patientId: string }>()
    const queryClient = useQueryClient()

    // Physio editable fields
    const [chiefComplaint, setChiefComplaint] = useState('')
    const [bodyRegions, setBodyRegions] = useState<string[]>([])
    const [nrsNow, setNrsNow] = useState('')
    const [nrsWorst, setNrsWorst] = useState('')
    const [nrsBest, setNrsBest] = useState('')
    const [onsetType, setOnsetType] = useState('')
    const [durationCategory, setDurationCategory] = useState('')
    const [aggravatingFactors, setAggravatingFactors] = useState<string[]>([])
    const [easingFactors, setEasingFactors] = useState<string[]>([])
    const [activitiesCannotDo, setActivitiesCannotDo] = useState('')
    const [activitiesDifficult, setActivitiesDifficult] = useState('')
    const [patientGoals, setPatientGoals] = useState('')
    const [redFlagResponses, setRedFlagResponses] = useState<Record<string, boolean>>({})

    const [confirmedUnit, setConfirmedUnit] = useState('')
    const [confirmedStyle, setConfirmedStyle] = useState('SEGMENTAL') // Default or fallback application context
    const [physioNotes, setPhysioNotes] = useState('')
    const [clinicalSummary, setClinicalSummary] = useState('')
    const [redFlagAction, setRedFlagAction] = useState('')
    const [validationError, setValidationError] = useState<string | null>(null)

    // Track which fields were edited (so we only send changes)
    const [editedFields, setEditedFields] = useState<Set<string>>(new Set())
    const markEdited = (field: string) => {
        setEditedFields(prev => new Set(prev).add(field))
    }

    const { data, isLoading } = useQuery({
        queryKey: ['subjective', id],
        queryFn: async () => {
            const res = await api.get(`/physio/subjective/${id}`)
            return res.data
        },
        enabled: !!id,
    })

    const subjective: any = data

    React.useEffect(() => {
        if (!data) return

        if (data.suggestedUnit && !confirmedUnit) {
            setConfirmedUnit(data.suggestedUnit)
        }
        if (data.physioNotes && !physioNotes) {
            setPhysioNotes(data.physioNotes)
        }

        // Hydrate editable fields
        setChiefComplaint(data.chiefComplaint ?? '')
        setBodyRegions(data.bodyRegions ?? [])
        setNrsNow(data.nrsNow?.toString() ?? '')
        setNrsWorst(data.nrsWorst?.toString() ?? '')
        setNrsBest(data.nrsBest?.toString() ?? '')
        setOnsetType(data.onsetType ?? '')
        setDurationCategory(data.durationCategory ?? '')
        setAggravatingFactors(data.aggravatingFactors ?? [])
        setEasingFactors(data.easingFactors ?? [])
        setActivitiesCannotDo(data.activitiesCannotDo ?? '')
        setActivitiesDifficult(data.activitiesDifficult ?? '')
        setPatientGoals(data.patientGoals ?? '')
        setRedFlagResponses(data.redFlagResponses ?? {})
        setEditedFields(new Set())  // reset edits on fresh data
    }, [data])

    const hasRedFlag = redFlagResponses?.anyFlagged === true

    const validateMutation = useMutation({
        mutationFn: async () => {
            const body: any = {
                status: hasRedFlag && !redFlagAction.trim() ? 'FLAGGED_FOR_DISCUSSION' : 'VALIDATED',
                confirmedUnit,
                confirmedStyle,
                physioAmendments: redFlagAction || undefined,
                physioNotes: physioNotes || undefined,
                clinicalSummary: clinicalSummary || undefined,
            }

            // Surgical payload: Only merge fields explicitly processed by the user
            if (editedFields.has('chiefComplaint')) body.chiefComplaint = chiefComplaint
            if (editedFields.has('bodyRegions')) body.bodyRegions = bodyRegions
            if (editedFields.has('nrsNow')) body.nrsNow = nrsNow ? parseInt(nrsNow) : null
            if (editedFields.has('nrsWorst')) body.nrsWorst = nrsWorst ? parseInt(nrsWorst) : null
            if (editedFields.has('nrsBest')) body.nrsBest = nrsBest ? parseInt(nrsBest) : null
            if (editedFields.has('onsetType')) body.onsetType = onsetType || null
            if (editedFields.has('durationCategory')) body.durationCategory = durationCategory || null
            if (editedFields.has('aggravatingFactors')) body.aggravatingFactors = aggravatingFactors
            if (editedFields.has('easingFactors')) body.easingFactors = easingFactors
            if (editedFields.has('activitiesCannotDo')) body.activitiesCannotDo = activitiesCannotDo || null
            if (editedFields.has('activitiesDifficult')) body.activitiesDifficult = activitiesDifficult || null
            if (editedFields.has('patientGoals')) body.patientGoals = patientGoals || null
            if (editedFields.has('redFlagResponses')) body.redFlagResponses = redFlagResponses

            return api.post(`/physio/subjective/${id}/validate`, body)
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patient-record', patientId] })
            queryClient.invalidateQueries({ queryKey: ['patient-subjectives', patientId] })
            queryClient.invalidateQueries({ queryKey: ['physio-alerts'] })

            if (hasRedFlag) {
                router.replace({
                    pathname: '/(physio)/patient/[patientId]',
                    params: { patientId },
                })
            } else {
                router.replace({
                    pathname: '/(physio)/objective/new',
                    params: { patientId, subjectiveId: id },
                })
            }
        },
        onError: (err: any) => {
            setValidationError(
                err?.response?.data?.message
                ?? 'Could not validate the assessment. Please try again.'
            )
        },
    })

    const onValidate = () => {
        if (!confirmedUnit) {
            setValidationError('Please confirm the clinical unit before validating.')
            return
        }
        if (hasRedFlag && !redFlagAction.trim()) {
            setValidationError(
                'This patient has flagged urgent concerns. Please document your action plan before validating.'
            )
            return
        }
        setValidationError(null)
        validateMutation.mutate()
    }

    if (isLoading || !subjective) {
        return (
            <SafeAreaView style={styles.safe}>
                <View style={styles.loadingWrap}>
                    <Text style={styles.loadingText}>Loading assessment...</Text>
                </View>
            </SafeAreaView>
        )
    }

    return (
        <SafeAreaView style={styles.safe}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={[styles.backBtn, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
                    <ArrowLeft size={16} color={Colors.p400} />
                    <Text style={styles.backText}>Back</Text>
                </TouchableOpacity>
                <View style={styles.headerCenter}>
                    <Text style={styles.headerTitle}>Validate Assessment</Text>
                    <Text style={styles.headerSub}>
                        Submitted {new Date(subjective.createdAt).toLocaleDateString('en-NG', {
                            day: 'numeric', month: 'short', year: 'numeric',
                        })}
                    </Text>
                </View>
                <Badge
                    label={subjective.status === 'VALIDATED' ? 'Validated' : 'Pending'}
                    variant={subjective.status === 'VALIDATED' ? 'success' : 'warning'}
                />
            </View>

            {/* Red flag alert banner */}
            {hasRedFlag && (
                <View style={styles.redFlagBanner}>
                    <AlertTriangle size={24} color={Colors.white} />
                    <View style={styles.redFlagBannerText}>
                        <Text style={styles.redFlagBannerTitle}>
                            Red flag — immediate clinical attention required
                        </Text>
                        <Text style={styles.redFlagBannerSub}>
                            Urgent concerns flagged by patient. Document your action plan before validating.
                        </Text>
                    </View>
                </View>
            )}

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >

                    {/* ── SECTION 1: Measurements ── */}
                    <Section title="Measurements" icon={Ruler}>
                        {subjective.heightCm && (
                            <ReadRow
                                label="BMI"
                                value={subjective.bmi
                                    ? `${subjective.bmi} · ${subjective.heightCm}cm · ${subjective.weightKg}kg`
                                    : `Height: ${subjective.heightCm}cm · Weight: ${subjective.weightKg}kg`
                                }
                            />
                        )}
                    </Section>

                    {/* ── SECTION 2: Chief Complaint (Editable) ── */}
                    <Section title="Chief Complaint & History" icon={MessageCircle}>
                        <View style={{ position: 'relative' }}>
                            <Input
                                label="Chief complaint"
                                value={chiefComplaint}
                                onChangeText={(v) => { setChiefComplaint(v); markEdited('chiefComplaint') }}
                                multiline
                                style={{ minHeight: 60 }}
                            />
                            {editedFields.has('chiefComplaint') && (
                                <Text style={styles.absoluteEditHint}>● Edited</Text>
                            )}
                        </View>

                        <FieldLabel text="Onset type" isEdited={editedFields.has('onsetType')} />
                        <View style={styles.chipRow}>
                            {ONSET_TYPES.map(opt => {
                                const selected = onsetType === opt.value
                                return (
                                    <TouchableOpacity
                                        key={opt.value}
                                        style={[styles.chip, selected && styles.chipSelected]}
                                        onPress={() => { setOnsetType(opt.value); markEdited('onsetType') }}
                                    >
                                        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                                            {opt.label}
                                        </Text>
                                    </TouchableOpacity>
                                )
                            })}
                        </View>

                        <FieldLabel text="Duration" isEdited={editedFields.has('durationCategory')} />
                        <View style={styles.chipRow}>
                            {DURATION_CATEGORIES.map(opt => {
                                const selected = durationCategory === opt.value
                                return (
                                    <TouchableOpacity
                                        key={opt.value}
                                        style={[styles.chip, selected && styles.chipSelected]}
                                        onPress={() => { setDurationCategory(opt.value); markEdited('durationCategory') }}
                                    >
                                        <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                                            {opt.label}
                                        </Text>
                                    </TouchableOpacity>
                                )
                            })}
                        </View>

                        <ReadRow label="Onset description" value={subjective.onsetDescription} />
                        <ReadRow label="Duration detail" value={subjective.durationDescription} />
                        <ReadRow label="Diurnal pattern" value={subjective.diurnalPattern} />

                        <MultiChipPicker
                            label="Body regions"
                            options={BODY_REGIONS}
                            selected={bodyRegions}
                            isEdited={editedFields.has('bodyRegions')}
                            onToggle={(v) => {
                                setBodyRegions(prev => toggleInArray(prev, v))
                                markEdited('bodyRegions')
                            }}
                        />

                        {subjective.symptomCharacter?.length > 0 && (
                            <View style={styles.fieldGroup}>
                                <Text style={styles.subLabel}>Symptom character</Text>
                                <ChipList items={subjective.symptomCharacter} />
                            </View>
                        )}
                    </Section>

                    {/* ── SECTION 3: Pain Scores (Editable) ── */}
                    <Section title="Pain Scores (NRS)" icon={Thermometer}>
                        <View style={{ flexDirection: 'row', gap: Spacing.md, position: 'relative' }}>
                            <View style={{ flex: 1 }}>
                                <Input
                                    label="NRS now"
                                    value={nrsNow}
                                    onChangeText={(v) => { setNrsNow(v); markEdited('nrsNow') }}
                                    keyboardType="numeric"
                                    placeholder="0-10"
                                />
                                {editedFields.has('nrsNow') && <Text style={styles.editedHint}>● Edited</Text>}
                            </View>
                            <View style={{ flex: 1 }}>
                                <Input
                                    label="NRS worst"
                                    value={nrsWorst}
                                    onChangeText={(v) => { setNrsWorst(v); markEdited('nrsWorst') }}
                                    keyboardType="numeric"
                                    placeholder="0-10"
                                />
                                {editedFields.has('nrsWorst') && <Text style={styles.editedHint}>● Edited</Text>}
                            </View>
                            <View style={{ flex: 1 }}>
                                <Input
                                    label="NRS best"
                                    value={nrsBest}
                                    onChangeText={(v) => { setNrsBest(v); markEdited('nrsBest') }}
                                    keyboardType="numeric"
                                    placeholder="0-10"
                                />
                                {editedFields.has('nrsBest') && <Text style={styles.editedHint}>● Edited</Text>}
                            </View>
                        </View>

                        <MultiChipPicker
                            label="Aggravating factors"
                            options={AGGRAVATING}
                            selected={aggravatingFactors}
                            isEdited={editedFields.has('aggravatingFactors')}
                            onToggle={(v) => {
                                setAggravatingFactors(prev => toggleInArray(prev, v))
                                markEdited('aggravatingFactors')
                            }}
                        />

                        <MultiChipPicker
                            label="Easing factors"
                            options={EASING}
                            selected={easingFactors}
                            isEdited={editedFields.has('easingFactors')}
                            onToggle={(v) => {
                                setEasingFactors(prev => toggleInArray(prev, v))
                                markEdited('easingFactors')
                            }}
                        />

                        <View style={{ position: 'relative' }}>
                            <Input
                                label="Activities patient cannot do"
                                value={activitiesCannotDo}
                                onChangeText={(v) => { setActivitiesCannotDo(v); markEdited('activitiesCannotDo') }}
                                multiline
                                style={{ minHeight: 60 }}
                            />
                            {editedFields.has('activitiesCannotDo') && (
                                <Text style={styles.absoluteEditHint}>● Edited</Text>
                            )}
                        </View>

                        <View style={{ position: 'relative' }}>
                            <Input
                                label="Activities patient finds difficult"
                                value={activitiesDifficult}
                                onChangeText={(v) => { setActivitiesDifficult(v); markEdited('activitiesDifficult') }}
                                multiline
                                style={{ minHeight: 60 }}
                            />
                            {editedFields.has('activitiesDifficult') && (
                                <Text style={styles.absoluteEditHint}>● Edited</Text>
                            )}
                        </View>
                    </Section>

                    {/* ── SECTION 4: Past History ── */}
                    <Section title="Past Medical History" icon={Clipboard} defaultOpen={false}>
                        {subjective.pastMedicalHistory?.conditions?.length > 0 && (
                            <View style={styles.fieldGroup}>
                                <Text style={styles.subLabel}>Medical conditions</Text>
                                <ChipList items={subjective.pastMedicalHistory.conditions} />
                            </View>
                        )}
                        <ReadRow
                            label="Surgical history"
                            value={subjective.pastSurgicalHistory?.operations?.[0]?.notes}
                        />
                        <ReadRow
                            label="Medications"
                            value={subjective.pastDrugHistory?.medications?.[0]?.notes}
                        />
                        <ReadRow
                            label="Allergies"
                            value={subjective.pastDrugHistory?.allergies?.[0]}
                        />
                        <ReadRow label="Previous episodes" value={subjective.previousEpisodes ? 'Yes' : 'No'} />
                        <ReadRow label="Previous episodes detail" value={subjective.previousEpisodesDetail} />
                        <ReadRow label="Previous treatment" value={subjective.previousTreatment ? 'Yes' : 'No'} />
                        <ReadRow label="Previous treatment detail" value={subjective.previousTreatmentDetail} />
                    </Section>

                    {/* ── SECTION 5: Red Flags (Editable Checkboxes) ── */}
                    <Section title="Red Flag Screen" icon={Shield} defaultOpen={hasRedFlag}>
                        <FieldLabel text="Red flag responses" isEdited={editedFields.has('redFlagResponses')} />
                        <View style={{ gap: Spacing.xs, marginBottom: Spacing.md }}>
                            {RED_FLAG_KEYS.map(key => {
                                const value = redFlagResponses[key] ?? false
                                return (
                                    <TouchableOpacity
                                        key={key}
                                        style={styles.flagRow}
                                        onPress={() => {
                                            const next = { ...redFlagResponses, [key]: !value }
                                            next.anyFlagged = RED_FLAG_KEYS.some(k => next[k] === true)
                                            setRedFlagResponses(next)
                                            markEdited('redFlagResponses')
                                        }}
                                    >
                                        <View style={[styles.flagCheck, value && styles.flagCheckOn]}>
                                            {value && <Check size={14} color={Colors.white} strokeWidth={2.5} />}
                                        </View>
                                        <Text style={styles.flagLabel}>{RED_FLAG_LABELS[key] ?? key}</Text>
                                    </TouchableOpacity>
                                )
                            })}
                        </View>

                        {hasRedFlag ? (
                            <View style={styles.redFlagSection}>
                                <View style={styles.redFlagAlert}>
                                    <Text style={styles.redFlagAlertText}>
                                        <AlertCircle size={16} color={Colors.danger} /> Clinical concerns are currently active.
                                    </Text>
                                </View>

                                {/* Physio action plan for red flags */}
                                <View style={styles.actionPlanWrap}>
                                    <View style={styles.actionPlanHeader}>
                                        <FieldLabel text="Your action plan *" />
                                        <SttButton
                                            compact
                                            context="red_flag_action_plan"
                                            onTranscript={t =>
                                                setRedFlagAction(prev => prev ? `${prev} ${t}` : t)
                                            }
                                        />
                                    </View>
                                    <TextInput
                                        style={styles.actionPlanInput}
                                        value={redFlagAction}
                                        onChangeText={setRedFlagAction}
                                        placeholder={
                                            'e.g. Patient advised to attend A&E immediately for urgent spinal assessment. ' +
                                            'Physiotherapy deferred pending medical clearance...'
                                        }
                                        placeholderTextColor={Colors.n400}
                                        multiline
                                        textAlignVertical="top"
                                    />
                                    <Text style={styles.actionPlanNote}>
                                        <AlertTriangle size={12} color={Colors.danger} /> This is a medico-legal record. Be specific and factual.
                                    </Text>
                                </View>
                            </View>
                        ) : (
                            <View style={styles.clearRow}>
                                <CheckCircle size={24} color={Colors.success} />
                                <Text style={styles.clearText}>No red flags raised</Text>
                            </View>
                        )}
                    </Section>

                    {/* ── SECTION 6: Life & Goals (Editable) ── */}
                    <Section title="Life & Patient Goals" icon={Target} defaultOpen={false}>
                        <ReadRow label="Occupation" value={subjective.occupation} />
                        <ReadRow label="Work impact" value={subjective.workImpact} />
                        <ReadRow label="Living with" value={subjective.livingWith} />
                        <ReadRow label="Community" value={subjective.communityParticipation} />
                        <ReadRow label="Home environment" value={subjective.homeEnvironmentChallenges} />

                        <View style={{ position: 'relative' }}>
                            <Input
                                label="Patient goals"
                                value={patientGoals}
                                onChangeText={(v) => { setPatientGoals(v); markEdited('patientGoals') }}
                                multiline
                                style={{ minHeight: 80 }}
                            />
                            {editedFields.has('patientGoals') && (
                                <Text style={styles.absoluteEditHint}>● Edited</Text>
                            )}
                        </View>
                    </Section>

                    {/* ── PHYSIO VALIDATION SECTION ── */}
                    <View style={styles.validationBlock}>
                        <View style={styles.validationHeader}>
                            <Text style={styles.validationTitle}>Physiotherapist Validation</Text>
                            <Text style={styles.validationSub}>
                                Confirm the clinical unit, add your clinical notes, then validate.
                                This record locks after validation and can only be amended with a timestamp.
                            </Text>
                        </View>

                        {/* Suggested unit from system */}
                        {subjective.suggestedUnit && (
                            <Card style={styles.suggestedUnit}>
                                <Text style={styles.suggestedUnitLabel}>System suggestion</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                                    {(() => {
                                        const unit = CLINICAL_UNITS.find(u => u.value === subjective.suggestedUnit)
                                        if (unit?.icon) {
                                            const Icon = unit.icon
                                            return <Icon size={16} color={Colors.p900} />
                                        }
                                        return <Building size={16} color={Colors.p900} />
                                    })()}
                                    <Text style={styles.suggestedUnitValue}>
                                        {CLINICAL_UNITS.find(u => u.value === subjective.suggestedUnit)?.label ?? subjective.suggestedUnit}
                                    </Text>
                                </View>
                                <Text style={styles.suggestedUnitNote}>
                                    Based on the patient's reported body regions and chief complaint.
                                    You confirm or override below.
                                </Text>
                            </Card>
                        )}

                        {/* Confirm clinical unit */}
                        <View style={styles.fieldWrap}>
                            <FieldLabel text="Confirm clinical unit *" />
                            <View style={styles.unitGrid}>
                                {CLINICAL_UNITS.map(u => (
                                    <TouchableOpacity
                                        key={u.value}
                                        style={[
                                            styles.unitChip,
                                            confirmedUnit === u.value && styles.unitChipOn,
                                        ]}
                                        onPress={() => setConfirmedUnit(u.value)}
                                        activeOpacity={0.8}
                                    >
                                        <View>
                                            <u.icon size={16} color={confirmedUnit === u.value ? Colors.white : Colors.n700} />
                                        </View>
                                        <Text style={[styles.unitChipLabel, confirmedUnit === u.value && styles.unitChipLabelOn]}>
                                            {u.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        {/* Clinical notes */}
                        <View style={styles.fieldWrap}>
                            <FieldLabel text="Physiotherapist notes (optional)" />
                            <TextInput
                                style={[styles.textInput, { minHeight: 100 }]}
                                value={physioNotes}
                                onChangeText={setPhysioNotes}
                                multiline
                                placeholder="Add any clinical observations or clarifications here before saving..."
                                textAlignVertical="top"
                                placeholderTextColor={Colors.n400}
                            />
                        </View>

                        {/* Red flag action plan fallback if displayed twice */}
                        {hasRedFlag && (
                            <View style={styles.fieldWrap}>
                                <FieldLabel text="Red flag action plan *" />
                                <TextInput
                                    style={[styles.textInput, { minHeight: 80, borderColor: Colors.danger }]}
                                    value={redFlagAction}
                                    onChangeText={setRedFlagAction}
                                    multiline
                                    placeholder="Document your clinical reasoning and action taken regarding the red flags..."
                                    textAlignVertical="top"
                                    placeholderTextColor={Colors.n400}
                                />
                            </View>
                        )}

                        <Text style={styles.lockNote}>
                            This record will lock immediately upon validation.
                        </Text>

                        {validationError && (
                            <View style={styles.validationErrorBox}>
                                <AlertCircle size={16} color={Colors.danger} />
                                <Text style={styles.validationErrorText}>{validationError}</Text>
                            </View>
                        )}

                        {/* Validate button */}
                        <Button
                            label="Validate assessment"
                            onPress={onValidate}
                            loading={validateMutation.isPending}
                            size="lg"
                            style={{ marginTop: Spacing.xl }}
                        />
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}

// ─── STYLES ──────────────────────────────────────────────────
const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.background },

    loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    loadingText: { color: Colors.n400, fontSize: FontSize.base },

    // Header
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: Colors.n900,
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md,
        gap: Spacing.md,
    },
    backBtn: { paddingRight: Spacing.sm },
    backText: { color: Colors.p400, fontSize: FontSize.sm, fontWeight: FontWeight.semibold },
    headerCenter: { flex: 1 },
    headerTitle: { color: Colors.white, fontSize: FontSize.base, fontWeight: FontWeight.bold },
    headerSub: { color: Colors.n400, fontSize: FontSize.xs, marginTop: 2 },

    // Red flag banner
    redFlagBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        backgroundColor: Colors.danger,
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.lg,
    },
    redFlagBannerIcon: { fontSize: 24, flexShrink: 0 },
    redFlagBannerText: { flex: 1 },
    redFlagBannerTitle: {
        color: Colors.white,
        fontWeight: FontWeight.bold,
        fontSize: FontSize.base,
    },
    redFlagBannerSub: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: FontSize.xs,
        marginTop: 3,
        lineHeight: 18,
    },

    scroll: { flexGrow: 1, padding: Spacing.xl, paddingBottom: 80, gap: Spacing.md },

    // Field groups within sections
    fieldGroup: { marginTop: Spacing.md },
    subLabel: {
        fontSize: FontSize.xs,
        fontWeight: '700',
        color: Colors.n500,
        textTransform: 'uppercase',
        letterSpacing: 0.4,
        marginBottom: Spacing.xs,
    },

    // Red flag section
    redFlagSection: { gap: Spacing.md },
    redFlagAlert: {
        backgroundColor: Colors.dangerBg,
        borderRadius: Radius.md,
        padding: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.danger,
    },
    redFlagAlertText: {
        color: Colors.danger,
        fontWeight: FontWeight.bold,
        fontSize: FontSize.sm,
    },

    actionPlanWrap: { gap: Spacing.xs, marginTop: Spacing.md },
    actionPlanHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    actionPlanInput: {
        borderWidth: 2,
        borderColor: Colors.danger,
        borderRadius: Radius.md,
        padding: Spacing.md,
        fontSize: FontSize.base,
        color: Colors.n900,
        backgroundColor: Colors.dangerBg,
        minHeight: 110,
        lineHeight: 22,
    },
    actionPlanNote: {
        fontSize: FontSize.xs,
        color: Colors.danger,
        fontWeight: FontWeight.semibold,
    },

    clearRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        paddingVertical: Spacing.md,
    },
    clearIcon: { fontSize: 24 },
    clearText: { fontSize: FontSize.base, color: Colors.success, fontWeight: FontWeight.semibold },

    // Validation block
    validationBlock: {
        backgroundColor: Colors.white,
        borderRadius: Radius.xl,
        borderWidth: 2,
        borderColor: Colors.p200,
        padding: Spacing.xl,
        gap: Spacing.xl,
        ...Shadow.md,
    },
    validationErrorBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        backgroundColor: Colors.dangerBg ?? '#FEE2E2',
        borderRadius: Radius.md,
        padding: Spacing.md,
        marginBottom: Spacing.md,
    },
    validationErrorText: {
        flex: 1,
        color: Colors.danger,
        fontSize: FontSize.sm,
        fontWeight: FontWeight.semibold,
    },
    validationHeader: { gap: Spacing.xs },
    validationTitle: {
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        color: Colors.n900,
    },
    validationSub: {
        fontSize: FontSize.sm,
        color: Colors.n500,
        lineHeight: 20,
    },

    suggestedUnit: {
        backgroundColor: Colors.p50,
        borderColor: Colors.p200,
        padding: Spacing.lg,
        gap: Spacing.xs,
    },
    suggestedUnitLabel: {
        fontSize: FontSize.xs,
        fontWeight: '700',
        color: Colors.p700,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    suggestedUnitValue: {
        fontSize: FontSize.base,
        fontWeight: FontWeight.bold,
        color: Colors.p900,
    },
    suggestedUnitNote: {
        fontSize: FontSize.xs,
        color: Colors.p700,
        lineHeight: 18,
    },

    fieldWrap: { gap: Spacing.xs },
    fieldHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    textInput: {
        borderWidth: 1.5,
        borderColor: Colors.n300,
        borderRadius: Radius.md,
        padding: Spacing.md,
        fontSize: FontSize.base,
        color: Colors.n900,
        backgroundColor: Colors.white,
        lineHeight: 22,
    },

    unitGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    unitChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderRadius: Radius.full,
        borderWidth: 1.5,
        borderColor: Colors.n200,
        backgroundColor: Colors.n50,
    },
    unitChipOn: { backgroundColor: Colors.p500, borderColor: Colors.p500 },
    unitChipLabel: { fontSize: FontSize.sm, color: Colors.n700, fontWeight: FontWeight.medium },
    unitChipLabelOn: { color: Colors.white, fontWeight: FontWeight.bold },

    alreadyValidated: {
        backgroundColor: Colors.successBg,
        borderColor: '#86EFAC',
        padding: Spacing.md,
    },
    alreadyValidatedText: {
        color: Colors.success,
        fontWeight: FontWeight.semibold,
        fontSize: FontSize.sm,
    },

    lockNote: {
        fontSize: FontSize.xs,
        color: Colors.n400,
        textAlign: 'center',
        lineHeight: 18,
    },

    // ─── ADDED CHIP, FLAG AND HINT STYLES ─────────────────────
    label: {
        fontSize: FontSize.xs,
        fontWeight: '700',
        color: Colors.n500,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: Spacing.xs,
        marginTop: Spacing.md,
    },
    chipRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.xs,
        marginBottom: Spacing.md,
    },
    chip: {
        paddingHorizontal: Spacing.md,
        paddingVertical: 8,
        borderRadius: Radius.full,
        borderWidth: 1,
        borderColor: Colors.n200,
        backgroundColor: Colors.white,
    },
    chipSelected: {
        borderColor: Colors.p500,
        backgroundColor: Colors.p50 ?? '#F0FDFA',
    },
    chipText: {
        fontSize: FontSize.sm,
        color: Colors.n700,
    },
    chipTextSelected: {
        color: Colors.p700,
        fontWeight: FontWeight.semibold,
    },
    flagRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        paddingVertical: 6,
    },
    flagCheck: {
        width: 22,
        height: 22,
        borderRadius: 4,
        borderWidth: 1.5,
        borderColor: Colors.n300,
        backgroundColor: Colors.white,
        alignItems: 'center',
        justifyContent: 'center',
    },
    flagCheckOn: {
        backgroundColor: Colors.danger,
        borderColor: Colors.danger,
    },
    flagLabel: {
        fontSize: FontSize.sm,
        color: Colors.n800,
        flex: 1,
    },
    editedHint: {
        fontSize: 11,
        color: Colors.warning,
        fontWeight: FontWeight.semibold,
    },
    absoluteEditHint: {
        position: 'absolute',
        top: 0,
        right: 0,
        fontSize: 11,
        color: Colors.warning,
        fontWeight: FontWeight.semibold,
    },
})