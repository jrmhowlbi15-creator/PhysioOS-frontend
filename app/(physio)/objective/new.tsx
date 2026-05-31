import React, { useState, useEffect, useRef } from 'react'
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, TextInput, Alert,
    KeyboardAvoidingView, Platform, ActivityIndicator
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
import { Bone, Brain, Activity, Baby, Users, Check, Clock, ChevronUp, ChevronDown, Star, ArrowLeft } from 'lucide-react-native'

// ─── CONSTANTS ───────────────────────────────────────────────
const CLINICAL_UNITS = [
    { value: 'ORTHOPAEDIC', label: 'Orthopaedic / MSK', icon: Bone },
    { value: 'NEUROLOGICAL', label: 'Neurological', icon: Brain },
    { value: 'CARDIOPULMONARY', label: 'Cardiopulmonary', icon: Activity },
    { value: 'PAEDIATRIC', label: 'Paediatric', icon: Baby },
    { value: 'GERIATRIC', label: 'Geriatric', icon: Users },
]

const ASSESSMENT_STYLES: Record<string, Array<{ value: string; label: string; desc: string }>> = {
    ORTHOPAEDIC: [
        { value: 'SEGMENTAL', label: 'Segmental', desc: 'Specific joint or spinal level' },
        { value: 'SYSTEMIC', label: 'Systemic', desc: 'Body-system-wide approach' },
        { value: 'FUNCTIONAL', label: 'Functional', desc: 'Task-based assessment' },
        { value: 'SCREENING', label: 'Screening', desc: 'Quick multi-region screen' },
    ],
    NEUROLOGICAL: [
        { value: 'CNS_FOCUS', label: 'CNS Focus', desc: 'Stroke, Parkinson\'s, MS, TBI' },
        { value: 'PNS_FOCUS', label: 'PNS Focus', desc: 'GBS, neuropathy, Bell\'s palsy' },
        { value: 'FUNCTIONAL', label: 'Functional / ADL', desc: 'Independence-focused' },
    ],
    CARDIOPULMONARY: [
        { value: 'RESPIRATORY_FOCUS', label: 'Respiratory', desc: 'Airway, breathing mechanics' },
        { value: 'CARDIAC_REHAB', label: 'Cardiac rehab', desc: 'Graded exercise progression' },
        { value: 'FUNCTIONAL', label: 'Exercise tolerance', desc: '6MWT, functional capacity' },
    ],
    PAEDIATRIC: [
        { value: 'NEURODEVELOPMENTAL', label: 'Neurodevelopmental', desc: 'Tone, reflexes, milestones' },
        { value: 'FUNCTIONAL', label: 'Paediatric MSK', desc: 'Joint, bone, muscle' },
    ],
    GERIATRIC: [
        { value: 'FALLS_PREVENTION', label: 'Falls prevention', desc: 'Balance, gait, falls risk' },
        { value: 'FUNCTIONAL', label: 'Functional / ADL', desc: 'Deconditioning, sarcopenia' },
        { value: 'FRAILTY_FUNCTIONAL', label: 'Frailty', desc: 'Generalised deconditioning' },
    ],
}

const MRC_GRADES = ['0', '1', '2', '3', '4', '5']

const OUTCOME_MEASURES: Record<string, Array<{ value: string; label: string; common: boolean }>> = {
    ORTHOPAEDIC: [
        { value: 'PSFS', label: 'PSFS — Patient-Specific Functional Scale', common: true },
        { value: 'OSWESTRY', label: 'Oswestry Disability Index', common: true },
        { value: 'NDI', label: 'NDI — Neck Disability Index', common: true },
        { value: 'DASH', label: 'DASH — Arm, Shoulder & Hand', common: true },
        { value: 'KOOS', label: 'KOOS — Knee Injury & OA Outcomes', common: true },
        { value: 'OXFORD_KNEE', label: 'Oxford Knee Score', common: true },
        { value: 'HOOS', label: 'HOOS — Hip Disability & OA Outcomes', common: true },
        { value: 'FAAM', label: 'FAAM — Foot & Ankle Ability Measure', common: true },
        { value: 'QUICK_DASH', label: 'QuickDASH (shortened)', common: false },
        { value: 'OXFORD_HIP', label: 'Oxford Hip Score', common: false },
        { value: 'ROLAND_MORRIS', label: 'Roland Morris Disability Questionnaire', common: false },
        { value: 'VISA_A', label: 'VISA-A (Achilles tendinopathy)', common: false },
    ],
    NEUROLOGICAL: [
        { value: 'BARTHEL_INDEX', label: 'Barthel Index (ADL independence)', common: true },
        { value: 'MODIFIED_RANKIN', label: 'Modified Rankin Scale (Stroke)', common: true },
        { value: 'BERG_BALANCE', label: 'Berg Balance Scale', common: true },
        { value: 'TUG', label: 'TUG — Timed Up and Go', common: true },
        { value: 'UPDRS_MOTOR', label: 'UPDRS Motor Subscale (Parkinson\'s)', common: true },
        { value: 'EDSS', label: 'EDSS — Expanded Disability (MS)', common: true },
        { value: 'FIM', label: 'FIM — Functional Independence', common: true },
        { value: 'PSFS', label: 'PSFS', common: false },
        { value: 'MOCA', label: 'MoCA — Cognitive Assessment', common: false },
    ],
    CARDIOPULMONARY: [
        { value: 'MRC_DYSPNOEA', label: 'MRC Dyspnoea Scale', common: true },
        { value: 'PSFS', label: '6-Minute Walk Test (6MWT)', common: true },
        { value: 'BARTHEL_INDEX', label: 'Borg Perceived Exertion Scale', common: true },
        { value: 'CAT_COPD', label: 'CAT — COPD Assessment Test', common: true },
        { value: 'NYHA', label: 'NYHA Heart Failure Classification', common: true },
    ],
    PAEDIATRIC: [
        { value: 'GMFCS', label: 'GMFCS — Gross Motor Classification', common: true },
        { value: 'AIMS', label: 'AIMS — Alberta Infant Motor Scale', common: true },
        { value: 'MACS', label: 'MACS — Manual Ability Classification', common: true },
        { value: 'PEDI_CAT', label: 'PEDI-CAT', common: true },
        { value: 'COPM', label: 'COPM — Canadian Occupational Performance', common: false },
    ],
    GERIATRIC: [
        { value: 'TUG', label: 'TUG — Timed Up and Go', common: true },
        { value: 'BERG_BALANCE', label: 'Berg Balance Scale', common: true },
        { value: 'FES_I', label: 'FES-I — Falls Efficacy Scale', common: true },
        { value: 'BARTHEL_INDEX', label: 'Barthel Index', common: true },
        { value: 'SPPB', label: 'SPPB — Short Physical Performance', common: true },
        { value: 'TINETTI_POMA', label: 'Tinetti POMA — Balance & Gait', common: true },
        { value: 'CLINICAL_FRAILTY_SCALE', label: 'Clinical Frailty Scale', common: true },
        { value: 'MOCA', label: 'MoCA — Cognitive Assessment', common: false },
        { value: 'MMSE', label: 'MMSE', common: false },
    ],
}

// ─── SECTION WRAPPER ─────────────────────────────────────────
function ObjSection({
    label, children, collapsible = false,
}: {
    label: string
    children: React.ReactNode
    collapsible?: boolean
}) {
    const [open, setOpen] = useState(true)
    return (
        <View style={os.wrap}>
            <TouchableOpacity
                style={os.header}
                onPress={() => collapsible && setOpen(o => !o)}
                activeOpacity={collapsible ? 0.7 : 1}
            >
                <Text style={os.label}>{label}</Text>
                {collapsible && (open ? <ChevronUp size={16} color={Colors.n400} /> : <ChevronDown size={16} color={Colors.n400} />)}
            </TouchableOpacity>
            {open && <View style={os.body}>{children}</View>}
        </View>
    )
}
const os = StyleSheet.create({
    wrap: { marginBottom: Spacing.lg },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: Colors.n800,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md,
        borderRadius: Radius.md,
        marginBottom: Spacing.md,
    },
    label: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.white, textTransform: 'uppercase', letterSpacing: 0.7 },
    chevron: { color: Colors.n400, fontSize: FontSize.sm },
    body: { gap: Spacing.md },
})

// ─── FIELD LABEL ─────────────────────────────────────────────
function FieldLabel({ text }: { text: string }) {
    return <Text style={fl.text}>{text}</Text>
}
const fl = StyleSheet.create({
    text: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.n600, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: Spacing.xs },
})

// ─── STT TEXT FIELD ──────────────────────────────────────────
function SttField({
    label, value, onChange, placeholder, minHeight = 80, context,
}: {
    label: string
    value: string
    onChange: (t: string) => void
    placeholder: string
    minHeight?: number
    context: string
}) {
    return (
        <View style={sf.wrap}>
            <View style={sf.labelRow}>
                <FieldLabel text={label} />
                <SttButton
                    compact
                    context={context}
                    onTranscript={t => onChange(value ? `${value} ${t}` : t)}
                />
            </View>
            <TextInput
                style={[sf.input, { minHeight }]}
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
const sf = StyleSheet.create({
    wrap: { gap: Spacing.xs },
    labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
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

// ─── ROM ROW ─────────────────────────────────────────────────
interface RomRow {
    movement: string
    activeRom: string
    passiveRom: string
    painAtEnd: boolean
    endFeel: string
    side: string
}

function RomTable({
    rows, onChange, onAdd,
}: {
    rows: RomRow[]
    onChange: (i: number, field: keyof RomRow, val: any) => void
    onAdd: () => void
}) {
    return (
        <View style={rt.wrap}>
            {/* Header */}
            <View style={rt.headerRow}>
                {['Movement', 'Active°', 'Passive°', 'Pain', 'End feel', 'Side'].map(h => (
                    <Text key={h} style={rt.headerCell}>{h}</Text>
                ))}
            </View>
            {rows.map((row, i) => (
                <View key={i} style={rt.row}>
                    <TextInput
                        style={[rt.cell, rt.cellFirst]}
                        value={row.movement}
                        onChangeText={v => onChange(i, 'movement', v)}
                        placeholder="Movement"
                        placeholderTextColor={Colors.n400}
                    />
                    <TextInput
                        style={rt.cell}
                        value={row.activeRom}
                        onChangeText={v => onChange(i, 'activeRom', v)}
                        placeholder="°"
                        keyboardType="numeric"
                        placeholderTextColor={Colors.n400}
                    />
                    <TextInput
                        style={rt.cell}
                        value={row.passiveRom}
                        onChangeText={v => onChange(i, 'passiveRom', v)}
                        placeholder="°"
                        keyboardType="numeric"
                        placeholderTextColor={Colors.n400}
                    />
                    <TouchableOpacity
                        style={[rt.cell, rt.boolCell, row.painAtEnd && rt.boolCellOn]}
                        onPress={() => onChange(i, 'painAtEnd', !row.painAtEnd)}
                    >
                        <Text style={[rt.boolText, row.painAtEnd && rt.boolTextOn]}>
                            {row.painAtEnd ? 'Yes' : 'No'}
                        </Text>
                    </TouchableOpacity>
                    <TextInput
                        style={rt.cell}
                        value={row.endFeel}
                        onChangeText={v => onChange(i, 'endFeel', v)}
                        placeholder="Firm"
                        placeholderTextColor={Colors.n400}
                    />
                    <TextInput
                        style={rt.cell}
                        value={row.side}
                        onChangeText={v => onChange(i, 'side', v)}
                        placeholder="Bil"
                        placeholderTextColor={Colors.n400}
                    />
                </View>
            ))}
            <TouchableOpacity style={rt.addRow} onPress={onAdd}>
                <Text style={rt.addText}>+ Add movement</Text>
            </TouchableOpacity>
        </View>
    )
}
const rt = StyleSheet.create({
    wrap: { borderWidth: 1, borderColor: Colors.n200, borderRadius: Radius.md, overflow: 'hidden' },
    headerRow: { flexDirection: 'row', backgroundColor: Colors.n100 },
    headerCell: { flex: 1, fontSize: 10, fontWeight: '700', color: Colors.n500, padding: Spacing.sm, textAlign: 'center', textTransform: 'uppercase' },
    row: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: Colors.n100 },
    cell: {
        flex: 1,
        padding: Spacing.sm,
        fontSize: FontSize.sm,
        color: Colors.n900,
        textAlign: 'center',
        borderRightWidth: 1,
        borderRightColor: Colors.n100,
        minHeight: 40,
    },
    cellFirst: { flex: 1.5, textAlign: 'left' },
    boolCell: { alignItems: 'center', justifyContent: 'center' },
    boolCellOn: { backgroundColor: Colors.dangerBg },
    boolText: { fontSize: FontSize.xs, color: Colors.n500, fontWeight: FontWeight.medium },
    boolTextOn: { color: Colors.danger, fontWeight: FontWeight.bold },
    addRow: { padding: Spacing.md, alignItems: 'center' },
    addText: { fontSize: FontSize.sm, color: Colors.p500, fontWeight: FontWeight.semibold },
})

// ─── MRC MUSCLE ROW ──────────────────────────────────────────
interface MrcRow {
    muscleGroup: string
    leftGrade: string
    rightGrade: string
    notes: string
}

function MrcTable({
    rows, onChange, onAdd,
}: {
    rows: MrcRow[]
    onChange: (i: number, field: keyof MrcRow, val: string) => void
    onAdd: () => void
}) {
    const getGradeColor = (g: string) => {
        if (g === '5') return Colors.p500
        if (g === '4') return Colors.p300
        if (g === '3') return Colors.info
        if (g === '2') return Colors.warning
        if (g === '1' || g === '0') return Colors.danger
        return Colors.n300
    }

    return (
        <View style={mt.wrap}>
            <View style={mt.headerRow}>
                {['Muscle / Movement', 'L Grade', 'R Grade', 'Notes'].map(h => (
                    <Text key={h} style={mt.headerCell}>{h}</Text>
                ))}
            </View>
            {rows.map((row, i) => (
                <View key={i} style={mt.row}>
                    <TextInput
                        style={[mt.cell, mt.cellFirst]}
                        value={row.muscleGroup}
                        onChangeText={v => onChange(i, 'muscleGroup', v)}
                        placeholder="e.g. Knee extensors"
                        placeholderTextColor={Colors.n400}
                    />
                    {/* Left grade */}
                    <View style={mt.gradeCell}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            <View style={mt.gradeRow}>
                                {MRC_GRADES.map(g => (
                                    <TouchableOpacity
                                        key={g}
                                        style={[
                                            mt.gradeDot,
                                            row.leftGrade === g && { backgroundColor: getGradeColor(g) },
                                        ]}
                                        onPress={() => onChange(i, 'leftGrade', g)}
                                    >
                                        <Text style={[
                                            mt.gradeDotText,
                                            row.leftGrade === g && { color: Colors.white },
                                        ]}>
                                            {g}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </ScrollView>
                    </View>
                    {/* Right grade */}
                    <View style={mt.gradeCell}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            <View style={mt.gradeRow}>
                                {MRC_GRADES.map(g => (
                                    <TouchableOpacity
                                        key={g}
                                        style={[
                                            mt.gradeDot,
                                            row.rightGrade === g && { backgroundColor: getGradeColor(g) },
                                        ]}
                                        onPress={() => onChange(i, 'rightGrade', g)}
                                    >
                                        <Text style={[
                                            mt.gradeDotText,
                                            row.rightGrade === g && { color: Colors.white },
                                        ]}>
                                            {g}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </ScrollView>
                    </View>
                    <TextInput
                        style={mt.cell}
                        value={row.notes}
                        onChangeText={v => onChange(i, 'notes', v)}
                        placeholder="Notes"
                        placeholderTextColor={Colors.n400}
                    />
                </View>
            ))}
            <TouchableOpacity style={mt.addRow} onPress={onAdd}>
                <Text style={mt.addText}>+ Add muscle group</Text>
            </TouchableOpacity>
        </View>
    )
}
const mt = StyleSheet.create({
    wrap: { borderWidth: 1, borderColor: Colors.n200, borderRadius: Radius.md, overflow: 'hidden' },
    headerRow: { flexDirection: 'row', backgroundColor: Colors.n100 },
    headerCell: { flex: 1, fontSize: 10, fontWeight: '700', color: Colors.n500, padding: Spacing.sm, textTransform: 'uppercase' },
    row: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: Colors.n100, alignItems: 'center' },
    cell: {
        flex: 1,
        padding: Spacing.sm,
        fontSize: FontSize.sm,
        color: Colors.n900,
        minHeight: 48,
    },
    cellFirst: { flex: 2 },
    gradeCell: { flex: 1, paddingVertical: Spacing.xs },
    gradeRow: { flexDirection: 'row', gap: 3, paddingHorizontal: Spacing.xs },
    gradeDot: {
        width: 26, height: 26,
        borderRadius: 13,
        backgroundColor: Colors.n100,
        alignItems: 'center',
        justifyContent: 'center',
    },
    gradeDotText: { fontSize: 11, fontWeight: FontWeight.bold, color: Colors.n600 },
    addRow: { padding: Spacing.md, alignItems: 'center' },
    addText: { fontSize: FontSize.sm, color: Colors.p500, fontWeight: FontWeight.semibold },
})

// ─── OUTCOME MEASURE SELECTOR ────────────────────────────────
function OmSelector({
    unit, selected, onToggle,
}: {
    unit: string
    selected: string[]
    onToggle: (v: string) => void
}) {
    const measures = OUTCOME_MEASURES[unit] ?? []
    const common = measures.filter(m => m.common)
    const others = measures.filter(m => !m.common)

    return (
        <View style={oms.wrap}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Star size={12} color={Colors.p700} fill={Colors.p700} />
                <Text style={[oms.subLabel, { marginBottom: 0 }]}>Most common for {unit}</Text>
            </View>
            <View style={oms.chips}>
                {common.map(m => {
                    const on = selected.includes(m.value)
                    return (
                        <TouchableOpacity
                            key={m.value}
                            style={[oms.chip, on && oms.chipOn]}
                            onPress={() => onToggle(m.value)}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                {on && <Check size={14} color={Colors.white} />}
                                <Text style={[oms.chipText, on && oms.chipTextOn]}>
                                    {m.label}
                                </Text>
                            </View>
                        </TouchableOpacity>
                    )
                })}
            </View>
            {others.length > 0 && (
                <>
                    <Text style={[oms.subLabel, { marginTop: Spacing.md }]}>Other tools</Text>
                    <View style={oms.chips}>
                        {others.map(m => {
                            const on = selected.includes(m.value)
                            return (
                                <TouchableOpacity
                                    key={m.value}
                                    style={[oms.chip, on && oms.chipOn]}
                                    onPress={() => onToggle(m.value)}
                                >
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                        {on && <Check size={14} color={Colors.white} />}
                                        <Text style={[oms.chipText, on && oms.chipTextOn]}>
                                            {m.label}
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            )
                        })}
                    </View>
                </>
            )}
        </View>
    )
}
const oms = StyleSheet.create({
    wrap: { gap: Spacing.sm },
    subLabel: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.n500, textTransform: 'uppercase', letterSpacing: 0.5 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    chip: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderRadius: Radius.full,
        borderWidth: 1.5,
        borderColor: Colors.n200,
        backgroundColor: Colors.n50,
    },
    chipOn: { backgroundColor: Colors.p500, borderColor: Colors.p500 },
    chipText: { fontSize: FontSize.sm, color: Colors.n600, fontWeight: FontWeight.medium },
    chipTextOn: { color: Colors.white },
})

// ─── DEFAULT MRC ROWS BY UNIT ────────────────────────────────
const DEFAULT_MRC: Record<string, MrcRow[]> = {
    ORTHOPAEDIC: [
        { muscleGroup: 'Hip flexors (iliopsoas)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Hip extensors (gluteus maximus)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Hip abductors (gluteus medius)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Knee extensors (quadriceps)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Knee flexors (hamstrings)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Ankle dorsiflexors (tib ant)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Ankle plantarflexors (gastroc)', leftGrade: '', rightGrade: '', notes: '' },
    ],
    NEUROLOGICAL: [
        { muscleGroup: 'Shoulder abduction (C5)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Elbow flexion (C6)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Wrist extension (C7)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Finger extension (C7)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Hip flexion (L2/3)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Knee extension (L3/4)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Ankle dorsiflexion (L4/5)', leftGrade: '', rightGrade: '', notes: '' },
    ],
    GERIATRIC: [
        { muscleGroup: 'Grip strength (dynamometer)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: '30-sec chair stand (reps)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Hip extensors', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Knee extensors', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Ankle dorsiflexors', leftGrade: '', rightGrade: '', notes: '' },
    ],
    CARDIOPULMONARY: [
        { muscleGroup: 'Gross upper limb (bilateral)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Gross lower limb (bilateral)', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Respiratory muscle use', leftGrade: '', rightGrade: '', notes: '' },
    ],
    PAEDIATRIC: [
        { muscleGroup: 'Gross upper limb', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Gross lower limb', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Hip abductors', leftGrade: '', rightGrade: '', notes: '' },
        { muscleGroup: 'Ankle dorsiflexors', leftGrade: '', rightGrade: '', notes: '' },
    ],
}

const DEFAULT_ROM: RomRow[] = [
    { movement: '', activeRom: '', passiveRom: '', painAtEnd: false, endFeel: '', side: '' },
    { movement: '', activeRom: '', passiveRom: '', painAtEnd: false, endFeel: '', side: '' },
    { movement: '', activeRom: '', passiveRom: '', painAtEnd: false, endFeel: '', side: '' },
]

const SECTIONS = [
    'Unit & Style',
    'Observation',
    'Palpation & ROM',
    'Muscle Power',
    'Special Tests',
    'Outcome Measures',
    'ICF & Impression',
    'Treatment Plan',
]

// ─── MAIN SCREEN ─────────────────────────────────────────────
export default function ObjectiveNew() {
    const { patientId, subjectiveId, appointmentId, editId } =
        useLocalSearchParams<{
            patientId: string;
            subjectiveId?: string;
            appointmentId?: string;
            editId?: string;     // ← if present, we're editing this record
        }>()

    const isEditMode = !!editId
    const queryClient = useQueryClient()
    const { data: existingRecord, isLoading: isLoadingRecord } = useQuery({
        queryKey: ['objective-detail', editId],
        queryFn: async () => (await api.get(`/physio/objective/${editId}`)).data,
        enabled: isEditMode,
    })
    const scrollRef = useRef<ScrollView>(null)

    const [step, setStep] = useState(0)
    const [loading, setLoading] = useState(false)

    // Step 0 — unit & style
    const [unit, setUnit] = useState('')
    const [style, setStyle] = useState('')

    // Step 1 — observation
    const [observationNotes, setObservationNotes] = useState('')
    const [palpationNotes, setPalpationNotes] = useState('')

    // Step 2 — ROM
    const [romRows, setRomRows] = useState<RomRow[]>(DEFAULT_ROM)
    const [romNotes, setRomNotes] = useState('')

    // Step 3 — muscle power
    const [mrcMode, setMrcMode] = useState<'gross' | 'individual' | 'both'>('individual')
    const [mrcRows, setMrcRows] = useState<MrcRow[]>([])
    const [mrcNotes, setMrcNotes] = useState('')

    // Step 4 — special tests
    const [specialTests, setSpecialTests] = useState('')
    const [neurologicalNotes, setNeurologicalNotes] = useState('')

    // Step 5 — outcome measures
    const [selectedOMs, setSelectedOMs] = useState<string[]>([])
    const [omScoresNotes, setOmScoresNotes] = useState('')

    // Step 6 — ICF
    const [icfBodyFunction, setIcfBodyFunction] = useState('')
    const [icfActivity, setIcfActivity] = useState('')
    const [icfParticipation, setIcfParticipation] = useState('')
    const [icfContextual, setIcfContextual] = useState('')
    const [clinicalImpression, setClinicalImpression] = useState('')
    const [problemList, setProblemList] = useState('')

    // Step 7 — plan
    const [interventions, setInterventions] = useState<string[]>([])
    const [sessionsPerWeek, setSessionsPerWeek] = useState('')
    const [estimatedWeeks, setEstimatedWeeks] = useState('')
    const [shortTermGoal, setShortTermGoal] = useState('')
    const [longTermGoal, setLongTermGoal] = useState('')
    const [homeProgRequired, setHomeProgRequired] = useState(true)

    useEffect(() => {
        if (!existingRecord) return

        // Hydrate all form fields from the existing record
        setUnit(existingRecord.clinicalUnit ?? '')
        setStyle(existingRecord.assessmentStyle ?? '')
        setObservationNotes(existingRecord.observationNotes ?? '')
        setPalpationNotes(existingRecord.palpationNotes ?? '')
        setRomRows(existingRecord.rangeOfMotion ?? [])
        setRomNotes(existingRecord.romNotes ?? '')
        setMrcMode(existingRecord.musclePowerMode ?? '')
        setMrcRows(existingRecord.musclePowerData ?? [])
        setMrcNotes(existingRecord.musclePowerNotes ?? '')
        setSpecialTests(existingRecord.unitSpecificData?.specialTestsNotes ?? '')
        setNeurologicalNotes(existingRecord.neurologicalNotes ?? '')
        setSelectedOMs(existingRecord.outcomeMeasuresSelected ?? [])
        setOmScoresNotes(existingRecord.outcomeMeasureScores?.[0]?.notes ?? '')
        setIcfBodyFunction(existingRecord.icfBodyFunction ?? '')
        setIcfActivity(existingRecord.icfActivity ?? '')
        setIcfParticipation(existingRecord.icfParticipation ?? '')
        setIcfContextual(existingRecord.icfContextual ?? '')
        setClinicalImpression(existingRecord.clinicalImpression ?? '')
        setProblemList((existingRecord.problemList ?? []).join('\n'))
        setInterventions(existingRecord.proposedInterventions ?? [])
        setSessionsPerWeek(existingRecord.sessionsPerWeek?.toString() ?? '')
        setEstimatedWeeks(existingRecord.estimatedDurationWeeks?.toString() ?? '')
        setShortTermGoal(existingRecord.shortTermGoal ?? '')
        setLongTermGoal(existingRecord.longTermGoal ?? '')
        setHomeProgRequired(existingRecord.homeProgamRequired ?? false)
    }, [existingRecord])

    const INTERVENTIONS_LIST = [
        'Manual therapy', 'Exercise therapy', 'Gait retraining',
        'Balance training', 'Neurodevelopmental therapy (NDT)',
        'Task-specific training', 'TENS / electrotherapy',
        'Heat / cold therapy', 'Dry needling', 'Patient education',
        'Home program', 'Taping / bracing', 'Chest physiotherapy',
        'Airway clearance', 'Carer education', 'Falls prevention programme',
    ]

    const toggleIntervention = (v: string) =>
        setInterventions(prev => prev.includes(v) ? prev.filter(x => x !== v) : [...prev, v])

    const toggleOM = (v: string) =>
        setSelectedOMs(prev => prev.includes(v) ? prev.filter(x => x !== v) : [...prev, v])

    const updateRomRow = (i: number, field: keyof RomRow, val: any) => {
        setRomRows(prev => prev.map((r, idx) => idx === i ? { ...r, [field]: val } : r))
    }

    const updateMrcRow = (i: number, field: keyof MrcRow, val: string) => {
        setMrcRows(prev => prev.map((r, idx) => idx === i ? { ...r, [field]: val } : r))
    }

    const onSelectUnit = (u: string) => {
        setUnit(u)
        setStyle('')
        setMrcRows(DEFAULT_MRC[u] ?? [])
    }

    const submitMutation = useMutation({
        mutationFn: async () => {
            const body = {
                patientId: patientId,
                clinicalUnit: unit,
                assessmentStyle: style,
                subjectiveId: subjectiveId,
                appointmentId: appointmentId,
                observationNotes,
                palpationNotes,
                rangeOfMotion: romRows.filter(r => r.movement),
                romNotes,
                musclePowerMode: mrcMode,
                musclePowerData: mrcRows.filter(r => r.muscleGroup),
                musclePowerNotes: mrcNotes,
                unitSpecificData: { specialTestsNotes: specialTests },
                neurologicalNotes,
                outcomeMeasuresSelected: selectedOMs,
                outcomeMeasureScores: [{ notes: omScoresNotes }],
                icfBodyFunction,
                icfActivity,
                icfParticipation,
                icfContextual,
                clinicalImpression,
                problemList: problemList.split('\n').filter(Boolean),
                proposedInterventions: interventions,
                sessionsPerWeek: sessionsPerWeek ? parseInt(sessionsPerWeek) : undefined,
                estimatedDurationWeeks: estimatedWeeks ? parseInt(estimatedWeeks) : undefined,
                shortTermGoal,
                longTermGoal,
                homeProgamRequired: homeProgRequired,
                syncStatus: 'SYNCED',
            }

            if (isEditMode) {
                return api.patch(`/physio/objective/${editId}`, body)
            } else {
                return api.post('/physio/objective', body)
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patient-record', patientId] })
            queryClient.invalidateQueries({ queryKey: ['patient-objectives', patientId] })
            if (isEditMode) {
                // Also refresh the detail screen we'll return to
                queryClient.invalidateQueries({ queryKey: ['objective-detail', editId] })
                router.back()
                return
            }
            if (homeProgRequired) {
                router.replace({
                    pathname: '/(physio)/programs/new',
                    params: { patientId },
                })
            } else {
                router.back()
            }
        },
        onError: (err: any) => {
            Alert.alert('Could not save', err?.response?.data?.message ?? 'Please try again')
        },
    })

    const goNext = () => {
        if (step === 0 && !unit) { Alert.alert('Select a clinical unit first'); return }
        if (step === 0 && !style) { Alert.alert('Select an assessment style first'); return }
        if (step < SECTIONS.length - 1) {
            setStep(s => s + 1)
            scrollRef.current?.scrollTo({ y: 0, animated: true })
        }
    }

    const goBack = () => {
        if (step > 0) {
            setStep(s => s - 1)
            scrollRef.current?.scrollTo({ y: 0, animated: true })
        } else {
            router.back()
        }
    }

    if (isEditMode && isLoadingRecord) {
        return (
            <SafeAreaView style={styles.safe}>
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <ActivityIndicator color={Colors.p500} size="large" />
                    <Text style={{ marginTop: Spacing.md, color: Colors.n500 }}>
                        Loading assessment...
                    </Text>
                </View>
            </SafeAreaView>
        )
    }

    return (
        <SafeAreaView style={styles.safe}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={goBack} style={styles.backBtn}>
                    <ArrowLeft size={24} color={Colors.p400} />
                </TouchableOpacity>
                <View style={styles.headerCenter}>
                    <Text style={styles.headerTitle}>
                        {isEditMode ? 'Edit Objective Assessment' : 'Objective Assessment'}
                    </Text>
                    <Text style={styles.headerSub}>{SECTIONS[step]} · {step + 1}/{SECTIONS.length}</Text>
                </View>
                <View style={{ width: 36 }} />
            </View>

            {/* Progress */}
            <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${((step + 1) / SECTIONS.length) * 100}%` }]} />
            </View>

            {/* Section pills */}
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.sectionPills}
            >
                {SECTIONS.map((s, i) => (
                    <TouchableOpacity
                        key={i}
                        style={[
                            styles.pill,
                            i === step && styles.pillActive,
                            i < step && styles.pillDone,
                        ]}
                        onPress={() => i <= step && setStep(i)}
                    >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                            {i < step && <Check size={12} color={Colors.p300} />}
                            <Text style={[
                                styles.pillText,
                                i === step && styles.pillTextActive,
                                i < step && styles.pillTextDone,
                            ]}>
                                {s}
                            </Text>
                        </View>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    ref={scrollRef}
                    contentContainerStyle={styles.scroll}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >

                    {/* ── STEP 0: Unit & Style ── */}
                    {step === 0 && (
                        <View style={styles.stepContent}>
                            <Text style={styles.stepTitle}>Clinical unit</Text>
                            <Text style={styles.stepSub}>
                                Select the clinical unit for this assessment.
                                The template and outcome measures will adjust automatically.
                            </Text>

                            <View style={styles.unitGrid}>
                                {CLINICAL_UNITS.map(u => (
                                    <TouchableOpacity
                                        key={u.value}
                                        style={[styles.unitCard, unit === u.value && styles.unitCardOn]}
                                        onPress={() => onSelectUnit(u.value)}
                                        activeOpacity={0.8}
                                    >
                                        <View style={styles.unitIconWrap}>
                                            <u.icon size={32} color={unit === u.value ? Colors.p500 : Colors.n400} />
                                        </View>
                                        <Text style={[styles.unitLabel, unit === u.value && styles.unitLabelOn]}>
                                            {u.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            {unit && (
                                <>
                                    <Text style={[styles.stepTitle, { marginTop: Spacing.xl }]}>
                                        Assessment style
                                    </Text>
                                    <Text style={styles.stepSub}>
                                        System suggestion shown. You confirm or override — your clinical judgement is final.
                                    </Text>
                                    <View style={styles.styleList}>
                                        {(ASSESSMENT_STYLES[unit] ?? []).map(s => (
                                            <TouchableOpacity
                                                key={s.value}
                                                style={[styles.styleCard, style === s.value && styles.styleCardOn]}
                                                onPress={() => setStyle(s.value)}
                                                activeOpacity={0.8}
                                            >
                                                <View style={[styles.styleRadio, style === s.value && styles.styleRadioOn]}>
                                                    {style === s.value && <View style={styles.styleRadioDot} />}
                                                </View>
                                                <View style={styles.styleText}>
                                                    <Text style={[styles.styleLabel, style === s.value && styles.styleLabelOn]}>
                                                        {s.label}
                                                    </Text>
                                                    <Text style={styles.styleDesc}>{s.desc}</Text>
                                                </View>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </>
                            )}
                        </View>
                    )}

                    {/* ── STEP 1: Observation ── */}
                    {step === 1 && (
                        <View style={styles.stepContent}>
                            <Text style={styles.stepTitle}>A — Observation</Text>
                            <SttField
                                label="Posture, gait, muscle wasting, skin changes"
                                value={observationNotes}
                                onChange={setObservationNotes}
                                placeholder="Posture: head position, shoulder level, spinal curves, pelvic alignment. Gait: normal / antalgic / Trendelenburg. Muscle wasting, asymmetry, swelling, bruising, scars..."
                                minHeight={120}
                                context="objective_observation"
                            />
                            <Text style={[styles.stepTitle, { marginTop: Spacing.xl }]}>B — Palpation</Text>
                            <SttField
                                label="Tenderness, temperature, swelling, tone"
                                value={palpationNotes}
                                onChange={setPalpationNotes}
                                placeholder="Tenderness: location, severity. Temperature changes. Swelling: type (soft/firm/fluctuant). Muscle spasm, guarding, trigger points..."
                                minHeight={100}
                                context="objective_palpation"
                            />
                        </View>
                    )}

                    {/* ── STEP 2: Palpation & ROM ── */}
                    {step === 2 && (
                        <View style={styles.stepContent}>
                            <Text style={styles.stepTitle}>C — Range of Motion</Text>
                            <Text style={styles.stepSub}>
                                Record active and passive ROM in degrees. Tap the Pain column to toggle.
                            </Text>
                            <RomTable
                                rows={romRows}
                                onChange={updateRomRow}
                                onAdd={() => setRomRows(prev => [...prev, { movement: '', activeRom: '', passiveRom: '', painAtEnd: false, endFeel: '', side: '' }])}
                            />
                            <SttField
                                label="ROM notes"
                                value={romNotes}
                                onChange={setRomNotes}
                                placeholder="Centralisation? Peripheralisation? Overpressure findings? Lateral shift?"
                                minHeight={60}
                                context="objective_rom"
                            />
                        </View>
                    )}

                    {/* ── STEP 3: Muscle Power ── */}
                    {step === 3 && (
                        <View style={styles.stepContent}>
                            <Text style={styles.stepTitle}>D — Muscle Power (MRC 0–5)</Text>
                            <Card style={styles.mrcLegend}>
                                <Text style={styles.mrcLegendText}>
                                    0 = No contraction  ·  1 = Flicker  ·  2 = Gravity eliminated{'\n'}
                                    3 = Against gravity  ·  4 = Against resistance (reduced)  ·  5 = Normal
                                </Text>
                            </Card>

                            <Text style={styles.fieldLabel}>Testing mode</Text>
                            <View style={styles.mrcModeRow}>
                                {(['gross', 'individual', 'both'] as const).map(m => (
                                    <TouchableOpacity
                                        key={m}
                                        style={[styles.mrcModeBtn, mrcMode === m && styles.mrcModeBtnOn]}
                                        onPress={() => setMrcMode(m)}
                                    >
                                        <Text style={[styles.mrcModeBtnText, mrcMode === m && styles.mrcModeBtnTextOn]}>
                                            {m.charAt(0).toUpperCase() + m.slice(1)}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            <MrcTable
                                rows={mrcRows}
                                onChange={updateMrcRow}
                                onAdd={() => setMrcRows(prev => [...prev, { muscleGroup: '', leftGrade: '', rightGrade: '', notes: '' }])}
                            />

                            <SttField
                                label="Muscle power notes"
                                value={mrcNotes}
                                onChange={setMrcNotes}
                                placeholder="Overall pattern, pain-limited testing, fatigue, functional strength observations..."
                                minHeight={60}
                                context="objective_muscle_power"
                            />
                        </View>
                    )}

                    {/* ── STEP 4: Special Tests & Neurology ── */}
                    {step === 4 && (
                        <View style={styles.stepContent}>
                            <Text style={styles.stepTitle}>E — Special Tests & Neurological Screen</Text>
                            <SttField
                                label="Special tests — name, result, interpretation"
                                value={specialTests}
                                onChange={setSpecialTests}
                                placeholder={unit === 'ORTHOPAEDIC'
                                    ? 'SLR: L +ve at 45° L5 dermatomal pain. Slump test: +ve. FABER: -ve. Waddell\'s signs: 1/5...'
                                    : unit === 'NEUROLOGICAL'
                                        ? 'Romberg: +ve. Finger-nose: mild dysmetria right. Babinski: extensor response right...'
                                        : 'Record relevant special tests for this unit...'
                                }
                                minHeight={120}
                                context="objective_special_tests"
                            />
                            <SttField
                                label="Neurological findings"
                                value={neurologicalNotes}
                                onChange={setNeurologicalNotes}
                                placeholder="Reflexes: knee jerk L4, ankle jerk S1. Sensation: dermatomes tested. Any UMN/LMN signs..."
                                minHeight={90}
                                context="objective_neurology"
                            />
                        </View>
                    )}

                    {/* ── STEP 5: Outcome Measures ── */}
                    {step === 5 && (
                        <View style={styles.stepContent}>
                            <Text style={styles.stepTitle}>F — Outcome Measures</Text>
                            <Text style={styles.stepSub}>
                                Most common tools for {unit} are shown first. Select all you will administer.
                            </Text>
                            {unit
                                ? <OmSelector unit={unit} selected={selectedOMs} onToggle={toggleOM} />
                                : <Text style={{ color: Colors.n400 }}>Select a clinical unit in step 1 first</Text>
                            }
                            <SttField
                                label="Scores and results"
                                value={omScoresNotes}
                                onChange={setOmScoresNotes}
                                placeholder="e.g. PSFS avg: 4.2/10 · Oswestry: 44% (severe disability) · STarT Back: High risk"
                                minHeight={60}
                                context="objective_outcome_measures"
                            />
                        </View>
                    )}

                    {/* ── STEP 6: ICF & Impression ── */}
                    {step === 6 && (
                        <View style={styles.stepContent}>
                            <Text style={styles.stepTitle}>G — ICF Classification</Text>
                            <Text style={styles.stepSub}>
                                Auto-populated from findings above. Edit as needed.
                            </Text>
                            <SttField
                                label="Body structure & function impairments"
                                value={icfBodyFunction}
                                onChange={setIcfBodyFunction}
                                placeholder="e.g. Reduced lumbar ROM, L5 sensory deficit, reduced quadriceps power bilaterally..."
                                minHeight={80}
                                context="icf_body_function"
                            />
                            <SttField
                                label="Activity limitations"
                                value={icfActivity}
                                onChange={setIcfActivity}
                                placeholder="e.g. Unable to walk >200m, difficulty with prayer positions, limited sit-to-stand..."
                                minHeight={80}
                                context="icf_activity"
                            />
                            <SttField
                                label="Participation restrictions"
                                value={icfParticipation}
                                onChange={setIcfParticipation}
                                placeholder="e.g. Off work 3 weeks, not attending mosque, stopped playing football..."
                                minHeight={80}
                                context="icf_participation"
                            />
                            <SttField
                                label="Contextual factors (environment & personal)"
                                value={icfContextual}
                                onChange={setIcfContextual}
                                placeholder="e.g. Manual labour (barrier), supportive family (facilitator), high fear avoidance (barrier)..."
                                minHeight={80}
                                context="icf_contextual"
                            />
                            <View style={styles.divider} />
                            <Text style={[styles.stepTitle, { marginTop: Spacing.md }]}>H — Clinical Impression</Text>
                            <SttField
                                label="Clinical impression"
                                value={clinicalImpression}
                                onChange={setClinicalImpression}
                                placeholder="Based on the assessment, my clinical findings suggest..."
                                minHeight={100}
                                context="clinical_impression"
                            />
                            <SttField
                                label="Problem list (one per line)"
                                value={problemList}
                                onChange={setProblemList}
                                placeholder={'1. Primary impairment\n2. Secondary impairment\n3. Key functional limitation'}
                                minHeight={90}
                                context="problem_list"
                            />
                        </View>
                    )}

                    {/* ── STEP 7: Treatment Plan ── */}
                    {step === 7 && (
                        <View style={styles.stepContent}>
                            <Text style={styles.stepTitle}>I — Treatment Plan</Text>

                            <Text style={styles.fieldLabel}>Proposed interventions</Text>
                            <View style={styles.interventionGrid}>
                                {INTERVENTIONS_LIST.map(iv => {
                                    const on = interventions.includes(iv)
                                    return (
                                        <TouchableOpacity
                                            key={iv}
                                            style={[styles.ivChip, on && styles.ivChipOn]}
                                            onPress={() => toggleIntervention(iv)}
                                        >
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                                {on && <Check size={14} color={Colors.white} />}
                                                <Text style={[styles.ivChipText, on && styles.ivChipTextOn]}>
                                                    {iv}
                                                </Text>
                                            </View>
                                        </TouchableOpacity>
                                    )
                                })}
                            </View>

                            <View style={styles.planRow}>
                                <View style={styles.planField}>
                                    <Text style={styles.fieldLabel}>Sessions / week</Text>
                                    <TextInput
                                        style={styles.planInput}
                                        value={sessionsPerWeek}
                                        onChangeText={setSessionsPerWeek}
                                        placeholder="e.g. 2"
                                        keyboardType="numeric"
                                        placeholderTextColor={Colors.n400}
                                    />
                                </View>
                                <View style={styles.planField}>
                                    <Text style={styles.fieldLabel}>Duration (weeks)</Text>
                                    <TextInput
                                        style={styles.planInput}
                                        value={estimatedWeeks}
                                        onChangeText={setEstimatedWeeks}
                                        placeholder="e.g. 6"
                                        keyboardType="numeric"
                                        placeholderTextColor={Colors.n400}
                                    />
                                </View>
                            </View>

                            <SttField
                                label="Short-term goal"
                                value={shortTermGoal}
                                onChange={setShortTermGoal}
                                placeholder="e.g. Reduce NRS from 7 to ≤4 within 2 weeks"
                                minHeight={60}
                                context="short_term_goal"
                            />
                            <SttField
                                label="Long-term goal"
                                value={longTermGoal}
                                onChange={setLongTermGoal}
                                placeholder="e.g. Return to trading work and prayer without pain within 6 weeks"
                                minHeight={60}
                                context="long_term_goal"
                            />

                            <View style={styles.homeProgramToggle}>
                                <View style={styles.homeProgramToggleLeft}>
                                    <Text style={styles.homeProgramToggleTitle}>Home program required?</Text>
                                    <Text style={styles.homeProgramToggleSub}>
                                        After saving, you will be prompted to prescribe exercises
                                    </Text>
                                </View>
                                <TouchableOpacity
                                    style={[styles.toggle, homeProgRequired && styles.toggleOn]}
                                    onPress={() => setHomeProgRequired(v => !v)}
                                >
                                    <View style={[styles.toggleThumb, homeProgRequired && styles.toggleThumbOn]} />
                                </TouchableOpacity>
                            </View>

                            <Card style={styles.lockNote}>
                                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.xs }}>
                                    <Clock size={14} color={Colors.n400} style={{ marginTop: 2 }} />
                                    <Text style={[styles.lockNoteText, { flex: 1 }]}>
                                        This record can be edited for 24 hours after saving.
                                        After 24 hours it locks — amendments are logged with timestamp and reason.
                                    </Text>
                                </View>
                            </Card>

                            {/* Save button */}
                            <Button
                                label={isEditMode ? 'Save changes' : 'Save objective assessment'}
                                onPress={() => submitMutation.mutate()}
                                loading={submitMutation.isPending}
                                size="lg"
                                style={{ marginTop: Spacing.xl }}
                            />
                        </View>
                    )}

                    {/* Navigation */}
                    {step < SECTIONS.length - 1 && (
                        <View style={styles.navRow}>
                            <Button
                                label="Back"
                                onPress={goBack}
                                variant="ghost"
                                style={{ flex: 1 }}
                            />
                            <Button
                                label={`Next: ${SECTIONS[step + 1]}`}
                                onPress={goNext}
                                style={{ flex: 2 }}
                            />
                        </View>
                    )}

                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.background },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.n900,
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md,
    },
    backBtn: { width: 36 },
    backText: { color: Colors.p400, fontSize: FontSize.xl },
    headerCenter: { flex: 1, alignItems: 'center' },
    headerTitle: { color: Colors.white, fontSize: FontSize.base, fontWeight: FontWeight.bold },
    headerSub: { color: Colors.n400, fontSize: FontSize.xs, marginTop: 2 },

    progressTrack: { height: 3, backgroundColor: Colors.n800 },
    progressFill: { height: '100%', backgroundColor: Colors.p500 },

    sectionPills: {
        backgroundColor: Colors.n900,
        paddingHorizontal: Spacing.xl,
        paddingBottom: Spacing.md,
        paddingTop: Spacing.sm,
        maxHeight: 48,
    },
    pill: {
        paddingHorizontal: Spacing.md,
        paddingVertical: 5,
        borderRadius: Radius.full,
        backgroundColor: Colors.n800,
        marginRight: Spacing.sm,
    },
    pillActive: { backgroundColor: Colors.p500 },
    pillDone: { backgroundColor: Colors.p800 },
    pillText: { fontSize: FontSize.xs, color: Colors.n500, fontWeight: FontWeight.medium },
    pillTextActive: { color: Colors.white, fontWeight: FontWeight.bold },
    pillTextDone: { color: Colors.p300 },

    scroll: { flexGrow: 1, paddingBottom: 60 },
    stepContent: { padding: Spacing.xxl, gap: Spacing.xl },
    stepTitle: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.n900 },
    stepSub: { fontSize: FontSize.sm, color: Colors.n500, lineHeight: 22, marginTop: -Spacing.md },
    fieldLabel: {
        fontSize: FontSize.xs,
        fontWeight: '700',
        color: Colors.n600,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: Spacing.xs,
    },
    divider: { height: 1, backgroundColor: Colors.n200, marginVertical: Spacing.sm },

    // Unit grid
    unitGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
    unitCard: {
        width: '47%',
        padding: Spacing.xl,
        borderRadius: Radius.lg,
        borderWidth: 2,
        borderColor: Colors.n200,
        backgroundColor: Colors.white,
        alignItems: 'center',
        gap: Spacing.sm,
        ...Shadow.sm,
    },
    unitCardOn: { borderColor: Colors.p500, backgroundColor: Colors.p50 },
    unitIconWrap: { marginBottom: Spacing.xs },
    unitLabel: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.n700, textAlign: 'center' },
    unitLabelOn: { color: Colors.p800 },

    // Style cards
    styleList: { gap: Spacing.sm },
    styleCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        padding: Spacing.lg,
        borderRadius: Radius.lg,
        borderWidth: 2,
        borderColor: Colors.n200,
        backgroundColor: Colors.white,
        ...Shadow.sm,
    },
    styleCardOn: { borderColor: Colors.p500, backgroundColor: Colors.p50 },
    styleRadio: {
        width: 22, height: 22,
        borderRadius: 11,
        borderWidth: 2,
        borderColor: Colors.n300,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    styleRadioOn: { borderColor: Colors.p500 },
    styleRadioDot: { width: 11, height: 11, borderRadius: 5.5, backgroundColor: Colors.p500 },
    styleText: { flex: 1 },
    styleLabel: { fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.n800 },
    styleLabelOn: { color: Colors.p800 },
    styleDesc: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3 },

    // MRC
    mrcLegend: { backgroundColor: Colors.n50, borderColor: Colors.n200, padding: Spacing.md },
    mrcLegendText: { fontSize: FontSize.xs, color: Colors.n600, lineHeight: 20 },
    mrcModeRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
    mrcModeBtn: {
        flex: 1,
        padding: Spacing.sm,
        borderRadius: Radius.md,
        borderWidth: 1.5,
        borderColor: Colors.n200,
        alignItems: 'center',
    },
    mrcModeBtnOn: { backgroundColor: Colors.p500, borderColor: Colors.p500 },
    mrcModeBtnText: { fontSize: FontSize.sm, color: Colors.n600, fontWeight: FontWeight.medium },
    mrcModeBtnTextOn: { color: Colors.white },

    // Plan
    planRow: { flexDirection: 'row', gap: Spacing.md },
    planField: { flex: 1 },
    planInput: {
        borderWidth: 1.5,
        borderColor: Colors.n300,
        borderRadius: Radius.md,
        padding: Spacing.md,
        fontSize: FontSize.base,
        color: Colors.n900,
        backgroundColor: Colors.white,
    },

    // Interventions
    interventionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    ivChip: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderRadius: Radius.full,
        borderWidth: 1.5,
        borderColor: Colors.n200,
        backgroundColor: Colors.n50,
    },
    ivChipOn: { backgroundColor: Colors.p500, borderColor: Colors.p500 },
    ivChipText: { fontSize: FontSize.sm, color: Colors.n600, fontWeight: FontWeight.medium },
    ivChipTextOn: { color: Colors.white },

    // Home program toggle
    homeProgramToggle: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: Colors.n50,
        borderRadius: Radius.lg,
        padding: Spacing.xl,
        borderWidth: 1,
        borderColor: Colors.n200,
    },
    homeProgramToggleLeft: { flex: 1 },
    homeProgramToggleTitle: { fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.n900 },
    homeProgramToggleSub: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3 },
    toggle: {
        width: 52, height: 30,
        borderRadius: 15,
        backgroundColor: Colors.n300,
        padding: 2,
        justifyContent: 'center',
    },
    toggleOn: { backgroundColor: Colors.p500 },
    toggleThumb: {
        width: 26, height: 26,
        borderRadius: 13,
        backgroundColor: Colors.white,
        ...Shadow.sm,
    },
    toggleThumbOn: { alignSelf: 'flex-end' },

    // Lock note
    lockNote: { backgroundColor: Colors.n800, borderColor: Colors.n700 },
    lockNoteText: { fontSize: FontSize.xs, color: Colors.n400, lineHeight: 18 },

    navRow: {
        flexDirection: 'row',
        gap: Spacing.md,
        paddingHorizontal: Spacing.xxl,
        paddingVertical: Spacing.xl,
        borderTopWidth: 1,
        borderTopColor: Colors.n200,
        backgroundColor: Colors.white,
    },
})