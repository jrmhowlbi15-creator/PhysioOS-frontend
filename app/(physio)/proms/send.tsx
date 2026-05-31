import React, { useState } from 'react'
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, Alert, Modal,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../../src/components/ui/Button'
import { Card } from '../../../src/components/ui/Card'
import { Badge } from '../../../src/components/ui/Badge'
import {
    Colors, FontSize, FontWeight,
    Spacing, Radius, Shadow,
} from '../../../src/theme'
import { api } from '../../../src/api/client'
import { Check, Send, ClipboardList, Flag, Smartphone, FileText, BarChart2, X, ChevronUp, ChevronDown, Star, ArrowLeft, ArrowRight } from 'lucide-react-native'

// ─── PROM CATALOGUE ──────────────────────────────────────────
const PROM_CATALOGUE: Record<string, Array<{
    value: string
    label: string
    desc: string
    common: boolean
    units: string[]
}>> = {
    'Patient-specific': [
        { value: 'PSFS', label: 'PSFS', desc: 'Patient-Specific Functional Scale — patient rates ability on self-chosen activities', common: true, units: ['ORTHOPAEDIC', 'NEUROLOGICAL', 'GERIATRIC'] },
        { value: 'PATIENT_SATISFACTION', label: 'Patient Satisfaction', desc: 'Custom satisfaction questionnaire — sent post-session and at discharge', common: true, units: ['ALL'] },
    ],
    'Orthopaedic / MSK': [
        { value: 'OSWESTRY', label: 'Oswestry Disability Index', desc: 'Low back pain disability — 10 sections, 0–100%', common: true, units: ['ORTHOPAEDIC'] },
        { value: 'NDI', label: 'NDI — Neck Disability Index', desc: 'Cervical spine disability — 10 sections, 0–100%', common: true, units: ['ORTHOPAEDIC'] },
        { value: 'DASH', label: 'DASH', desc: 'Disabilities of Arm, Shoulder & Hand — 30 items', common: true, units: ['ORTHOPAEDIC'] },
        { value: 'KOOS', label: 'KOOS', desc: 'Knee Injury & OA Outcomes Score', common: true, units: ['ORTHOPAEDIC'] },
        { value: 'OXFORD_KNEE', label: 'Oxford Knee Score', desc: '12-item knee function questionnaire', common: true, units: ['ORTHOPAEDIC'] },
        { value: 'HOOS', label: 'HOOS', desc: 'Hip Disability & OA Outcomes Score', common: true, units: ['ORTHOPAEDIC'] },
        { value: 'OXFORD_HIP', label: 'Oxford Hip Score', desc: '12-item hip function questionnaire', common: false, units: ['ORTHOPAEDIC'] },
        { value: 'FAAM', label: 'FAAM', desc: 'Foot & Ankle Ability Measure', common: false, units: ['ORTHOPAEDIC'] },
        { value: 'QUICK_DASH', label: 'QuickDASH', desc: 'Shortened 11-item upper limb disability', common: false, units: ['ORTHOPAEDIC'] },
        { value: 'ROLAND_MORRIS', label: 'Roland Morris', desc: 'Roland Morris Disability Questionnaire — low back', common: false, units: ['ORTHOPAEDIC'] },
        { value: 'VISA_A', label: 'VISA-A', desc: 'Victorian Institute of Sport Assessment — Achilles', common: false, units: ['ORTHOPAEDIC'] },
    ],
    'Neurological': [
        { value: 'MODIFIED_RANKIN', label: 'Modified Rankin Scale', desc: 'Stroke disability — 0 (no symptoms) to 6 (death)', common: true, units: ['NEUROLOGICAL'] },
        { value: 'BARTHEL_INDEX', label: 'Barthel Index', desc: 'Activities of daily living independence — 0–100', common: true, units: ['NEUROLOGICAL', 'GERIATRIC'] },
        { value: 'BERG_BALANCE', label: 'Berg Balance Scale', desc: '14-item balance assessment — 0 to 56', common: true, units: ['NEUROLOGICAL', 'GERIATRIC'] },
        { value: 'TUG', label: 'TUG', desc: 'Timed Up and Go — mobility and falls risk', common: true, units: ['NEUROLOGICAL', 'GERIATRIC'] },
        { value: 'UPDRS_MOTOR', label: 'UPDRS Motor', desc: 'Unified Parkinson\'s Disease Rating Scale — motor subscale', common: true, units: ['NEUROLOGICAL'] },
        { value: 'EDSS', label: 'EDSS', desc: 'Expanded Disability Status Scale — Multiple Sclerosis', common: true, units: ['NEUROLOGICAL'] },
        { value: 'FIM', label: 'FIM', desc: 'Functional Independence Measure — 18 items', common: true, units: ['NEUROLOGICAL'] },
        { value: 'MOCA', label: 'MoCA', desc: 'Montreal Cognitive Assessment — cognitive screen', common: false, units: ['NEUROLOGICAL', 'GERIATRIC'] },
    ],
    'Cardiopulmonary': [
        { value: 'MRC_DYSPNOEA', label: 'MRC Dyspnoea Scale', desc: 'Medical Research Council breathlessness grading — grades 1–5', common: true, units: ['CARDIOPULMONARY'] },
        { value: 'CAT_COPD', label: 'CAT — COPD Assessment', desc: 'COPD Assessment Test — 8 items, 0–40', common: true, units: ['CARDIOPULMONARY'] },
        { value: 'NYHA', label: 'NYHA Classification', desc: 'Heart failure functional classification — I to IV', common: true, units: ['CARDIOPULMONARY'] },
    ],
    'Paediatric': [
        { value: 'GMFCS', label: 'GMFCS', desc: 'Gross Motor Function Classification — Cerebral Palsy, levels I–V', common: true, units: ['PAEDIATRIC'] },
        { value: 'AIMS', label: 'AIMS', desc: 'Alberta Infant Motor Scale — under 18 months', common: true, units: ['PAEDIATRIC'] },
        { value: 'MACS', label: 'MACS', desc: 'Manual Ability Classification System — CP, levels I–V', common: true, units: ['PAEDIATRIC'] },
        { value: 'PEDI_CAT', label: 'PEDI-CAT', desc: 'Paediatric Evaluation of Disability Inventory', common: true, units: ['PAEDIATRIC'] },
        { value: 'COPM', label: 'COPM', desc: 'Canadian Occupational Performance Measure — parent-reported', common: false, units: ['PAEDIATRIC'] },
    ],
    'Geriatric': [
        { value: 'FES_I', label: 'FES-I', desc: 'Falls Efficacy Scale International — 16 items, fear of falling', common: true, units: ['GERIATRIC'] },
        { value: 'SPPB', label: 'SPPB', desc: 'Short Physical Performance Battery — balance, gait, chair stand', common: true, units: ['GERIATRIC'] },
        { value: 'TINETTI_POMA', label: 'Tinetti POMA', desc: 'Balance and gait assessment — 28 points max', common: true, units: ['GERIATRIC'] },
        { value: 'CLINICAL_FRAILTY_SCALE', label: 'Clinical Frailty Scale', desc: 'Frailty staging — 1 (very fit) to 9 (terminally ill)', common: true, units: ['GERIATRIC'] },
        { value: 'MMSE', label: 'MMSE', desc: 'Mini Mental State Examination — 30-item cognitive screen', common: false, units: ['GERIATRIC'] },
    ],
}

const TRIGGER_OPTIONS = [
    { value: 'MANUAL', label: 'Send now', icon: Send, desc: 'Send immediately to patient' },
    { value: 'POST_SESSION', label: 'After session', icon: ClipboardList, desc: 'Auto-send after each completed session' },
    { value: 'DISCHARGE', label: 'At discharge', icon: Flag, desc: 'Send when patient is discharged' },
]

// ─── PROM PICKER ─────────────────────────────────────────────
function PromPicker({
    selected, onSelect, onClose,
}: {
    selected: string
    onSelect: (val: string, label: string) => void
    onClose: () => void
}) {
    const [expandedGroup, setExpandedGroup] = useState<string | null>('Patient-specific')

    return (
        <View style={pp.overlay}>
            <View style={pp.sheet}>
                <View style={pp.header}>
                    <Text style={pp.title}>Select PROM tool</Text>
                    <TouchableOpacity onPress={onClose}>
                        <X size={22} color={Colors.n400} />
                    </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                    {Object.entries(PROM_CATALOGUE).map(([group, tools]) => (
                        <View key={group}>
                            <TouchableOpacity
                                style={pp.groupHeader}
                                onPress={() => setExpandedGroup(g => g === group ? null : group)}
                            >
                                <Text style={pp.groupLabel}>{group}</Text>
                                {expandedGroup === group ? <ChevronUp size={14} color={Colors.n400} /> : <ChevronDown size={14} color={Colors.n400} />}
                            </TouchableOpacity>

                            {expandedGroup === group && (
                                <View style={pp.groupItems}>
                                    {/* Common first */}
                                    {tools.filter(t => t.common).length > 0 && (
                                        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.xl, paddingTop: Spacing.md, paddingBottom: Spacing.xs, gap: 4 }}>
                                            <Star size={12} color={Colors.p700} fill={Colors.p700} />
                                            <Text style={[pp.commonLabel, { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0 }]}>Most common</Text>
                                        </View>
                                    )}
                                    {tools.filter(t => t.common).map(tool => (
                                        <TouchableOpacity
                                            key={tool.value}
                                            style={[pp.toolItem, selected === tool.value && pp.toolItemOn]}
                                            onPress={() => { onSelect(tool.value, tool.label); onClose() }}
                                            activeOpacity={0.8}
                                        >
                                            <View style={pp.toolLeft}>
                                                {selected === tool.value && (
                                                    <View style={pp.checkMarkWrap}>
                                                        <Check size={16} color={Colors.p500} strokeWidth={3} />
                                                    </View>
                                                )}
                                                <View style={pp.toolInfo}>
                                                    <Text style={[pp.toolLabel, selected === tool.value && pp.toolLabelOn]}>
                                                        {tool.label}
                                                    </Text>
                                                    <Text style={pp.toolDesc}>{tool.desc}</Text>
                                                </View>
                                            </View>
                                        </TouchableOpacity>
                                    ))}

                                    {/* Others */}
                                    {tools.filter(t => !t.common).length > 0 && (
                                        <>
                                            <Text style={pp.otherLabel}>Other tools</Text>
                                            {tools.filter(t => !t.common).map(tool => (
                                                <TouchableOpacity
                                                    key={tool.value}
                                                    style={[pp.toolItem, selected === tool.value && pp.toolItemOn]}
                                                    onPress={() => { onSelect(tool.value, tool.label); onClose() }}
                                                    activeOpacity={0.8}
                                                >
                                                    <View style={pp.toolLeft}>
                                                        {selected === tool.value && (
                                                            <View style={pp.checkMarkWrap}>
                                                                <Check size={16} color={Colors.p500} strokeWidth={3} />
                                                            </View>
                                                        )}
                                                        <View style={pp.toolInfo}>
                                                            <Text style={[pp.toolLabel, selected === tool.value && pp.toolLabelOn]}>
                                                                {tool.label}
                                                            </Text>
                                                            <Text style={pp.toolDesc}>{tool.desc}</Text>
                                                        </View>
                                                    </View>
                                                </TouchableOpacity>
                                            ))}
                                        </>
                                    )}
                                </View>
                            )}
                        </View>
                    ))}
                </ScrollView>
            </View>
        </View>
    )
}
const pp = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
    sheet: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: Radius.xl,
        borderTopRightRadius: Radius.xl,
        maxHeight: '88%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: Colors.n200,
    },
    title: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n900 },
    close: { fontSize: 22, color: Colors.n400 },

    groupHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md,
        backgroundColor: Colors.n50,
        borderBottomWidth: 1,
        borderBottomColor: Colors.n200,
    },
    groupLabel: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.n800 },
    groupChevron: { color: Colors.n400, fontSize: FontSize.sm },
    groupItems: { paddingBottom: Spacing.sm },

    commonLabel: {
        fontSize: FontSize.xs,
        fontWeight: '700',
        color: Colors.p700,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        paddingHorizontal: Spacing.xl,
        paddingTop: Spacing.md,
        paddingBottom: Spacing.xs,
    },
    otherLabel: {
        fontSize: FontSize.xs,
        fontWeight: '700',
        color: Colors.n400,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        paddingHorizontal: Spacing.xl,
        paddingTop: Spacing.md,
        paddingBottom: Spacing.xs,
    },

    toolItem: {
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.n50,
    },
    toolItemOn: { backgroundColor: Colors.p50 },
    toolLeft: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
    checkMarkWrap: { marginTop: 2, width: 16, alignItems: 'center' },
    toolInfo: { flex: 1 },
    toolLabel: { fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.n900 },
    toolLabelOn: { color: Colors.p800 },
    toolDesc: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3, lineHeight: 18 },
})

// ─── MAIN SCREEN ─────────────────────────────────────────────
export default function SendPromScreen() {
    const { patientId } = useLocalSearchParams<{ patientId: string }>()
    const queryClient = useQueryClient()

    const [showPicker, setShowPicker] = useState(false)
    const [selectedTool, setSelectedTool] = useState('')
    const [selectedLabel, setSelectedLabel] = useState('')
    const [promType, setPromType] = useState<'DIGITAL' | 'SCANNED_UPLOAD'>('DIGITAL')
    const [trigger, setTrigger] = useState('MANUAL')

    const sendMutation = useMutation({
        mutationFn: async () =>
            api.post('/physio/proms', {
                patientId,
                promType,
                promTool: selectedTool,
                trigger,
                dueDate: undefined,
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patient-proms', patientId] })
            Alert.alert(
                'PROM sent',
                `${selectedLabel} has been sent to the patient. You will be notified when they complete it.`,
                [{ text: 'OK', onPress: () => router.back() }]
            )
        },
        onError: (err: any) => {
            Alert.alert('Could not send', err?.response?.data?.message ?? 'Please try again')
        },
    })

    const onSend = () => {
        if (!selectedTool) {
            Alert.alert('Select a PROM tool first')
            return
        }
        sendMutation.mutate()
    }

    return (
        <SafeAreaView style={styles.safe}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={[styles.backBtn, { flexDirection: 'row', alignItems: 'center', gap: 4, width: undefined }]}>
                    <ArrowLeft size={16} color={Colors.n400} />
                    <Text style={styles.backText}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Send PROM</Text>
                <View style={{ width: 60 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

                {/* Type toggle */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Type</Text>
                    <View style={styles.typeRow}>
                        {[
                            { val: 'DIGITAL' as const, label: 'Digital', icon: Smartphone, desc: 'Patient fills in the app' },
                            { val: 'SCANNED_UPLOAD' as const, label: 'Scanned PDF', icon: FileText, desc: 'You upload a paper form' },
                        ].map(opt => (
                            <TouchableOpacity
                                key={opt.val}
                                style={[styles.typeCard, promType === opt.val && styles.typeCardOn]}
                                onPress={() => setPromType(opt.val)}
                                activeOpacity={0.8}
                            >
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: 2 }}>
                                    <opt.icon size={18} color={promType === opt.val ? Colors.p700 : Colors.n900} />
                                    <Text style={[styles.typeLabel, promType === opt.val && { color: Colors.p800 }]}>{opt.label}</Text>
                                </View>
                                <Text style={styles.typeDesc}>{opt.desc}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Tool selector */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>PROM Tool</Text>
                    <Text style={styles.sectionSub}>
                        Most common tools for each clinical unit are shown first
                    </Text>
                    <TouchableOpacity
                        style={styles.toolSelector}
                        onPress={() => setShowPicker(true)}
                        activeOpacity={0.85}
                    >
                        {selectedTool ? (
                            <View style={styles.toolSelectorSelected}>
                                <View>
                                    <Text style={styles.toolSelectorLabel}>{selectedLabel}</Text>
                                    <Text style={styles.toolSelectorValue}>{selectedTool}</Text>
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                                    <Text style={styles.toolSelectorChange}>Change</Text>
                                    <ArrowRight size={14} color={Colors.p500} />
                                </View>
                            </View>
                        ) : (
                            <Text style={styles.toolSelectorPlaceholder}>
                                Tap to select PROM tool...
                            </Text>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Trigger */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>When to send</Text>
                    <View style={styles.triggerList}>
                        {TRIGGER_OPTIONS.map(opt => (
                            <TouchableOpacity
                                key={opt.value}
                                style={[styles.triggerCard, trigger === opt.value && styles.triggerCardOn]}
                                onPress={() => setTrigger(opt.value)}
                                activeOpacity={0.8}
                            >
                                <View style={styles.triggerIconWrap}>
                                    <opt.icon size={24} color={trigger === opt.value ? Colors.p500 : Colors.n400} />
                                </View>
                                <View style={styles.triggerText}>
                                    <Text style={[styles.triggerLabel, trigger === opt.value && styles.triggerLabelOn]}>
                                        {opt.label}
                                    </Text>
                                    <Text style={styles.triggerDesc}>{opt.desc}</Text>
                                </View>
                                <View style={[styles.triggerRadio, trigger === opt.value && styles.triggerRadioOn]}>
                                    {trigger === opt.value && <View style={styles.triggerRadioDot} />}
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Preview */}
                {selectedTool && (
                    <Card style={styles.previewCard}>
                        <Text style={styles.previewTitle}>What the patient will receive</Text>
                        <View style={styles.previewContent}>
                            <View style={styles.previewIconWrap}>
                                <BarChart2 size={28} color={Colors.p500} />
                            </View>
                            <View style={styles.previewInfo}>
                                <Text style={styles.previewLabel}>{selectedLabel}</Text>
                                <Text style={styles.previewSub}>
                                    {promType === 'DIGITAL'
                                        ? 'Delivered as a chat-style questionnaire in the patient app'
                                        : 'You upload the completed paper form as a PDF'
                                    }
                                </Text>
                                <Text style={styles.previewTrigger}>
                                    Trigger: {trigger === 'MANUAL' ? 'Immediate' : trigger === 'POST_SESSION' ? 'After each session' : 'At discharge'}
                                </Text>
                            </View>
                        </View>
                    </Card>
                )}

                <Button
                    label={`Send ${selectedLabel || 'PROM'} to patient`}
                    onPress={onSend}
                    loading={sendMutation.isPending}
                    disabled={!selectedTool}
                    size="lg"
                    style={{ marginTop: Spacing.md }}
                />

            </ScrollView>

            <Modal visible={showPicker} animationType="slide" transparent>
                <PromPicker
                    selected={selectedTool}
                    onSelect={(val, label) => { setSelectedTool(val); setSelectedLabel(label) }}
                    onClose={() => setShowPicker(false)}
                />
            </Modal>
        </SafeAreaView>
    )
}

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
    backBtn: { width: 60 },
    backText: { color: Colors.n400, fontSize: FontSize.sm },
    headerTitle: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.white },

    scroll: { flexGrow: 1, padding: Spacing.xl, paddingBottom: 80, gap: Spacing.xl },

    section: { gap: Spacing.md },
    sectionTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.n900 },
    sectionSub: { fontSize: FontSize.xs, color: Colors.n500, marginTop: -Spacing.xs },

    typeRow: { flexDirection: 'row', gap: Spacing.md },
    typeCard: {
        flex: 1,
        padding: Spacing.xl,
        borderRadius: Radius.lg,
        borderWidth: 2,
        borderColor: Colors.n200,
        backgroundColor: Colors.white,
        gap: Spacing.xs,
        ...Shadow.sm,
    },
    typeCardOn: { borderColor: Colors.p500, backgroundColor: Colors.p50 },
    typeLabel: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.n900 },
    typeDesc: { fontSize: FontSize.xs, color: Colors.n500 },

    toolSelector: {
        borderWidth: 1.5,
        borderColor: Colors.n300,
        borderRadius: Radius.lg,
        padding: Spacing.xl,
        backgroundColor: Colors.white,
        minHeight: 64,
        justifyContent: 'center',
    },
    toolSelectorSelected: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    toolSelectorLabel: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.n900 },
    toolSelectorValue: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3 },
    toolSelectorChange: { fontSize: FontSize.sm, color: Colors.p500, fontWeight: FontWeight.semibold },
    toolSelectorPlaceholder: { fontSize: FontSize.base, color: Colors.n400 },

    triggerList: { gap: Spacing.sm },
    triggerCard: {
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
    triggerCardOn: { borderColor: Colors.p500, backgroundColor: Colors.p50 },
    triggerIconWrap: { flexShrink: 0 },
    triggerText: { flex: 1 },
    triggerLabel: { fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.n800 },
    triggerLabelOn: { color: Colors.p800 },
    triggerDesc: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3 },
    triggerRadio: {
        width: 22, height: 22,
        borderRadius: 11,
        borderWidth: 2,
        borderColor: Colors.n300,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    triggerRadioOn: { borderColor: Colors.p500 },
    triggerRadioDot: { width: 11, height: 11, borderRadius: 5.5, backgroundColor: Colors.p500 },

    previewCard: { padding: Spacing.xl },
    previewTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.n700, marginBottom: Spacing.md },
    previewContent: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
    previewIconWrap: { flexShrink: 0 },
    previewInfo: { flex: 1 },
    previewLabel: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.n900 },
    previewSub: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3, lineHeight: 18 },
    previewTrigger: { fontSize: FontSize.xs, color: Colors.p600, fontWeight: FontWeight.semibold, marginTop: Spacing.xs },
})