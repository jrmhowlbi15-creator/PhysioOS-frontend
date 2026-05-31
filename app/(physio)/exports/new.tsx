import React, { useState } from 'react'
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, Alert, ActivityIndicator,
    Switch,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery, useMutation } from '@tanstack/react-query'
import {
    Colors, FontSize, FontWeight,
    Spacing, Radius, Shadow,
} from '../../../src/theme'
import { api } from '../../../src/api/client'
import {
    ArrowLeft, FileText, Download, CheckCircle,
    User, ClipboardList, Activity, BookOpen,
    BarChart2, CreditCard, File, ChevronRight,
    Clock, Shield,
} from 'lucide-react-native'

// ─── TYPES ───────────────────────────────────────────────────

interface ExportSection {
    key: string
    label: string
    description: string
    icon: any
    default: boolean
}

// ─── EXPORT SECTIONS ─────────────────────────────────────────

const EXPORT_SECTIONS: ExportSection[] = [
    {
        key: 'profile',
        label: 'Patient Profile',
        description: 'Demographics, contact details, emergency contacts',
        icon: User,
        default: true,
    },
    {
        key: 'subjective',
        label: 'Subjective Assessments',
        description: 'All pre-assessments filled by the patient',
        icon: ClipboardList,
        default: true,
    },
    {
        key: 'objective',
        label: 'Objective Assessments',
        description: 'ROM, muscle power, special tests, clinical impression',
        icon: Activity,
        default: true,
    },
    {
        key: 'notes',
        label: 'Session Notes',
        description: 'All SOAP notes including amendments',
        icon: BookOpen,
        default: true,
    },
    {
        key: 'proms',
        label: 'PROMs & Outcome Measures',
        description: 'PSFS, DASH, KOOS, patient satisfaction scores',
        icon: BarChart2,
        default: true,
    },
    {
        key: 'programs',
        label: 'Home Exercise Programs',
        description: 'All assigned programs and compliance records',
        icon: CheckCircle,
        default: false,
    },
    {
        key: 'billing',
        label: 'Billing & Invoices',
        description: 'All invoices, payments, and outstanding balances',
        icon: CreditCard,
        default: false,
    },
]

const FORMAT_OPTIONS = [
    { value: 'PDF', label: 'PDF', description: 'Best for printing and sharing' },
    { value: 'JSON', label: 'JSON', description: 'Best for data transfer and records systems' },
]

// ─── SECTION TOGGLE ROW ──────────────────────────────────────

function SectionRow({
    section, enabled, onToggle,
}: {
    section: ExportSection
    enabled: boolean
    onToggle: (key: string, val: boolean) => void
}) {
    const Icon = section.icon
    return (
        <TouchableOpacity
            style={[sr.row, enabled && sr.rowOn]}
            onPress={() => onToggle(section.key, !enabled)}
            activeOpacity={0.8}
        >
            <View style={[sr.iconWrap, enabled && sr.iconWrapOn]}>
                <Icon size={18} color={enabled ? Colors.white : Colors.n500} />
            </View>
            <View style={sr.text}>
                <Text style={[sr.label, enabled && sr.labelOn]}>{section.label}</Text>
                <Text style={sr.desc}>{section.description}</Text>
            </View>
            <Switch
                value={enabled}
                onValueChange={val => onToggle(section.key, val)}
                trackColor={{ false: Colors.n200, true: Colors.p400 }}
                thumbColor={enabled ? Colors.p500 : Colors.white}
            />
        </TouchableOpacity>
    )
}
const sr = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        padding: Spacing.lg,
        backgroundColor: Colors.white,
        borderBottomWidth: 1,
        borderBottomColor: Colors.n100,
    },
    rowOn: { backgroundColor: Colors.p50 },
    iconWrap: {
        width: 40,
        height: 40,
        borderRadius: Radius.md,
        backgroundColor: Colors.n100,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    iconWrapOn: { backgroundColor: Colors.p500 },
    text: { flex: 1 },
    label: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.n800 },
    labelOn: { color: Colors.p900 },
    desc: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 2, lineHeight: 16 },
})

// ─── MAIN SCREEN ─────────────────────────────────────────────

export default function ExportsNew() {
    const { patientId } =
        useLocalSearchParams<{ patientId: string }>()

    // Which sections to include
    const [sections, setSections] = useState<Record<string, boolean>>(
        Object.fromEntries(EXPORT_SECTIONS.map(s => [s.key, s.default]))
    )
    const [format, setFormat] = useState<'PDF' | 'JSON'>('PDF')
    const [generated, setGenerated] = useState<any>(null)

    // Fetch patient name for the header
    const { data: patient } = useQuery({
        queryKey: ['patient-basic', patientId],
        queryFn: async () => {
            const res = await api.get(`/physio/patients/${patientId}`)
            return res.data
        },
        enabled: !!patientId,
    })

    const exportMutation = useMutation({
        mutationFn: async () =>
            api.post('/physio/exports', {
                patientId,
                format,
                sections: Object.entries(sections)
                    .filter(([, v]) => v)
                    .map(([k]) => k),
            }),
        onSuccess: (res) => {
            setGenerated(res.data)
        },
        onError: (err: any) => {
            Alert.alert(
                'Export failed',
                err?.response?.data?.message ?? 'Could not generate export. Please try again.'
            )
        },
    })

    const onToggle = (key: string, val: boolean) => {
        setSections(prev => ({ ...prev, [key]: val }))
    }

    const selectedCount = Object.values(sections).filter(Boolean).length

    const onSelectAll = () => {
        setSections(Object.fromEntries(EXPORT_SECTIONS.map(s => [s.key, true])))
    }

    const onGenerate = () => {
        if (selectedCount === 0) {
            Alert.alert(
                'Nothing selected',
                'Please select at least one section to include in the export.'
            )
            return
        }
        exportMutation.mutate()
    }

    // ── SUCCESS STATE ────────────────────────────────────────
    if (generated) {
        return (
            <SafeAreaView style={styles.safe}>
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={() => router.back()}
                        style={styles.backBtn}
                    >
                        <ArrowLeft size={16} color={Colors.p400} />
                        <Text style={styles.backText}>Back</Text>
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Export Ready</Text>
                    <View style={{ width: 60 }} />
                </View>

                <ScrollView contentContainerStyle={styles.successScroll}>
                    <View style={styles.successIconWrap}>
                        <CheckCircle size={56} color={Colors.p500} />
                    </View>

                    <Text style={styles.successTitle}>Export generated</Text>
                    <Text style={styles.successSub}>
                        The clinical record export for{' '}
                        <Text style={{ fontWeight: FontWeight.bold }}>
                            {patient?.fullName ?? 'this patient'}
                        </Text>{' '}
                        has been generated and saved to their documents.
                    </Text>

                    {/* Export details card */}
                    <View style={styles.exportCard}>
                        <View style={styles.exportCardRow}>
                            <File size={20} color={Colors.p500} />
                            <View style={styles.exportCardText}>
                                <Text style={styles.exportCardName}>
                                    {generated.fileName ?? `PhysioData_Export_${format}.${format.toLowerCase()}`}
                                </Text>
                                <Text style={styles.exportCardMeta}>
                                    {format} · {selectedCount} section{selectedCount !== 1 ? 's' : ''} ·{' '}
                                    {new Date().toLocaleDateString('en-NG', {
                                        day: 'numeric', month: 'short', year: 'numeric',
                                    })}
                                </Text>
                            </View>
                        </View>

                        {/* Download / open button */}
                        {generated.downloadUrl && (
                            <TouchableOpacity
                                style={styles.downloadBtn}
                                onPress={() => {
                                    // In production — open with Linking.openURL
                                    Alert.alert(
                                        'Download ready',
                                        'The file is available in the patient\'s Documents tab and at the link below:\n\n' +
                                        generated.downloadUrl
                                    )
                                }}
                            >
                                <Download size={16} color={Colors.white} />
                                <Text style={styles.downloadBtnText}>Download {format}</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* NDPA notice */}
                    <View style={styles.ndpaNotice}>
                        <Shield size={14} color={Colors.p700} />
                        <Text style={styles.ndpaNoticeText}>
                            This export is logged in the audit trail under your name and timestamp
                            in compliance with NDPA 2023. The download link expires in 1 hour.
                        </Text>
                    </View>

                    {/* Actions */}
                    <TouchableOpacity
                        style={styles.viewDocsBtn}
                        onPress={() => router.replace({
                            pathname: '/(physio)/patient/[patientId]',
                            params: { patientId, tab: 'documents' },
                        })}
                    >
                        <Text style={styles.viewDocsBtnText}>View in patient documents</Text>
                        <ChevronRight size={16} color={Colors.p500} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.anotherBtn}
                        onPress={() => setGenerated(null)}
                    >
                        <Text style={styles.anotherBtnText}>Generate another export</Text>
                    </TouchableOpacity>

                </ScrollView>
            </SafeAreaView>
        )
    }

    // ── MAIN FORM ────────────────────────────────────────────
    return (
        <SafeAreaView style={styles.safe}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => router.back()}
                    style={styles.backBtn}
                >
                    <ArrowLeft size={16} color={Colors.p400} />
                    <Text style={styles.backText}>Back</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Export Record</Text>
                <View style={{ width: 60 }} />
            </View>

            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
            >
                {/* Patient banner */}
                {patient && (
                    <View style={styles.patientBanner}>
                        <View style={styles.patientAvatar}>
                            <Text style={styles.patientAvatarText}>
                                {patient.fullName?.charAt(0) ?? 'P'}
                            </Text>
                        </View>
                        <View>
                            <Text style={styles.patientName}>{patient.fullName}</Text>
                            <Text style={styles.patientMeta}>
                                {patient.sex} · DOB {patient.dateOfBirth
                                    ? new Date(patient.dateOfBirth).toLocaleDateString('en-NG', {
                                        day: 'numeric', month: 'short', year: 'numeric',
                                    })
                                    : '—'
                                }
                            </Text>
                        </View>
                    </View>
                )}

                {/* Format picker */}
                <View style={styles.block}>
                    <Text style={styles.blockTitle}>Export format</Text>
                    <View style={styles.formatRow}>
                        {FORMAT_OPTIONS.map(f => (
                            <TouchableOpacity
                                key={f.value}
                                style={[
                                    styles.formatChip,
                                    format === f.value && styles.formatChipOn,
                                ]}
                                onPress={() => setFormat(f.value as any)}
                                activeOpacity={0.8}
                            >
                                <FileText
                                    size={18}
                                    color={format === f.value ? Colors.white : Colors.n500}
                                />
                                <View>
                                    <Text style={[
                                        styles.formatChipLabel,
                                        format === f.value && styles.formatChipLabelOn,
                                    ]}>
                                        {f.label}
                                    </Text>
                                    <Text style={[
                                        styles.formatChipDesc,
                                        format === f.value && styles.formatChipDescOn,
                                    ]}>
                                        {f.description}
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Section selector */}
                <View style={styles.block}>
                    <View style={styles.blockTitleRow}>
                        <Text style={styles.blockTitle}>
                            Sections to include ({selectedCount}/{EXPORT_SECTIONS.length})
                        </Text>
                        <TouchableOpacity onPress={onSelectAll}>
                            <Text style={styles.selectAll}>Select all</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.sectionList}>
                    {EXPORT_SECTIONS.map(section => (
                        <SectionRow
                            key={section.key}
                            section={section}
                            enabled={sections[section.key]}
                            onToggle={onToggle}
                        />
                    ))}
                </View>

                {/* Info box */}
                <View style={styles.infoBox}>
                    <Clock size={14} color={Colors.n500} />
                    <Text style={styles.infoText}>
                        The export download link expires after 1 hour for security.
                        The file is permanently saved to the patient's documents tab.
                    </Text>
                </View>

                <View style={styles.infoBox}>
                    <Shield size={14} color={Colors.p600} />
                    <Text style={[styles.infoText, { color: Colors.p700 }]}>
                        Exports are audit-logged with your name and timestamp
                        in compliance with NDPA 2023.
                    </Text>
                </View>

                {/* Generate button */}
                <TouchableOpacity
                    style={[
                        styles.generateBtn,
                        (exportMutation.isPending || selectedCount === 0) && styles.generateBtnDisabled,
                    ]}
                    onPress={onGenerate}
                    disabled={exportMutation.isPending || selectedCount === 0}
                    activeOpacity={0.85}
                >
                    {exportMutation.isPending ? (
                        <View style={styles.generateBtnInner}>
                            <ActivityIndicator color={Colors.white} size="small" />
                            <Text style={styles.generateBtnText}>Generating export...</Text>
                        </View>
                    ) : (
                        <View style={styles.generateBtnInner}>
                            <Download size={18} color={Colors.white} />
                            <Text style={styles.generateBtnText}>
                                Generate {format} export
                                {selectedCount > 0 ? ` · ${selectedCount} section${selectedCount !== 1 ? 's' : ''}` : ''}
                            </Text>
                        </View>
                    )}
                </TouchableOpacity>

            </ScrollView>
        </SafeAreaView>
    )
}

// ─── STYLES ──────────────────────────────────────────────────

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
    backBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    backText: { color: Colors.p400, fontSize: FontSize.sm, fontWeight: FontWeight.semibold },
    headerTitle: { color: Colors.white, fontSize: FontSize.base, fontWeight: FontWeight.bold },

    scroll: { flexGrow: 1, paddingBottom: 60, gap: Spacing.lg },

    patientBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.lg,
        backgroundColor: Colors.n800,
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.lg,
    },
    patientAvatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: Colors.p500,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    patientAvatarText: { color: Colors.white, fontSize: FontSize.lg, fontWeight: FontWeight.bold },
    patientName: { color: Colors.white, fontSize: FontSize.base, fontWeight: FontWeight.bold },
    patientMeta: { color: Colors.n400, fontSize: FontSize.xs, marginTop: 2 },

    block: {
        paddingHorizontal: Spacing.xl,
        paddingTop: Spacing.lg,
    },
    blockTitleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    blockTitle: {
        fontSize: FontSize.xs,
        fontWeight: '700',
        color: Colors.n600,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: Spacing.sm,
    },
    selectAll: {
        fontSize: FontSize.sm,
        color: Colors.p500,
        fontWeight: FontWeight.semibold,
    },

    formatRow: { flexDirection: 'row', gap: Spacing.md },
    formatChip: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        padding: Spacing.lg,
        borderRadius: Radius.md,
        borderWidth: 1.5,
        borderColor: Colors.n200,
        backgroundColor: Colors.white,
    },
    formatChipOn: { backgroundColor: Colors.p500, borderColor: Colors.p500 },
    formatChipLabel: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.n800 },
    formatChipLabelOn: { color: Colors.white },
    formatChipDesc: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 2 },
    formatChipDescOn: { color: 'rgba(255,255,255,0.75)' },

    sectionList: {
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: Colors.n100,
    },

    infoBox: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: Spacing.sm,
        marginHorizontal: Spacing.xl,
        backgroundColor: Colors.n50,
        borderRadius: Radius.md,
        padding: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.n200,
    },
    infoText: {
        flex: 1,
        fontSize: FontSize.xs,
        color: Colors.n500,
        lineHeight: 18,
    },

    generateBtn: {
        marginHorizontal: Spacing.xl,
        marginBottom: Spacing.xl,
        backgroundColor: Colors.p500,
        borderRadius: Radius.md,
        padding: Spacing.lg,
        ...Shadow.md,
    },
    generateBtnDisabled: { backgroundColor: Colors.n300 },
    generateBtnInner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.md,
    },
    generateBtnText: {
        color: Colors.white,
        fontSize: FontSize.base,
        fontWeight: FontWeight.bold,
    },

    // Success state
    successScroll: {
        flexGrow: 1,
        padding: Spacing.xxl,
        gap: Spacing.xl,
        alignItems: 'center',
    },
    successIconWrap: {
        width: 96,
        height: 96,
        borderRadius: 48,
        backgroundColor: Colors.p50,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: Spacing.xl,
    },
    successTitle: {
        fontSize: FontSize.xxl,
        fontWeight: FontWeight.bold,
        color: Colors.n900,
        textAlign: 'center',
    },
    successSub: {
        fontSize: FontSize.base,
        color: Colors.n500,
        textAlign: 'center',
        lineHeight: 22,
    },

    exportCard: {
        width: '100%',
        backgroundColor: Colors.white,
        borderRadius: Radius.lg,
        borderWidth: 1,
        borderColor: Colors.n200,
        padding: Spacing.xl,
        gap: Spacing.lg,
        ...Shadow.sm,
    },
    exportCardRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
    },
    exportCardText: { flex: 1 },
    exportCardName: {
        fontSize: FontSize.base,
        fontWeight: FontWeight.bold,
        color: Colors.n900,
    },
    exportCardMeta: {
        fontSize: FontSize.xs,
        color: Colors.n500,
        marginTop: 2,
    },
    downloadBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.sm,
        backgroundColor: Colors.p500,
        borderRadius: Radius.md,
        padding: Spacing.md,
    },
    downloadBtnText: {
        color: Colors.white,
        fontWeight: FontWeight.bold,
        fontSize: FontSize.base,
    },

    ndpaNotice: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: Spacing.sm,
        width: '100%',
        backgroundColor: Colors.p50,
        borderRadius: Radius.md,
        borderWidth: 1,
        borderColor: Colors.p200,
        padding: Spacing.md,
    },
    ndpaNoticeText: {
        flex: 1,
        fontSize: FontSize.xs,
        color: Colors.p700,
        lineHeight: 18,
    },

    viewDocsBtn: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: Colors.white,
        borderRadius: Radius.md,
        borderWidth: 1.5,
        borderColor: Colors.p200,
        padding: Spacing.lg,
    },
    viewDocsBtnText: {
        color: Colors.p600,
        fontWeight: FontWeight.semibold,
        fontSize: FontSize.base,
    },

    anotherBtn: { paddingVertical: Spacing.md },
    anotherBtnText: {
        color: Colors.n500,
        fontSize: FontSize.sm,
        fontWeight: FontWeight.medium,
        textAlign: 'center',
    },
})
