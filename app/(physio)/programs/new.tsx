import React, { useState } from 'react'
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, TextInput, Alert,
    FlatList, Modal, Platform
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../../src/components/ui/Button'
import { Card } from '../../../src/components/ui/Card'
import { Badge } from '../../../src/components/ui/Badge'
import {
    Colors, FontSize, FontWeight,
    Spacing, Radius, Shadow,
} from '../../../src/theme'
import { api } from '../../../src/api/client'
import { AlarmClock, Lightbulb, ClipboardList, Dumbbell, Video, X, ArrowLeft, Plus, Check } from 'lucide-react-native'

// ─── TYPES ───────────────────────────────────────────────────
interface ExerciseLibraryItem {
    id: string
    name: string
    description: string | null
    videoSource: string
    videoUrl: string | null
    videoDurationSecs: number | null
    bodyRegions: string[]
    conditionTags: string[]
    whyItHelpsText: string | null
}

interface PrescribedExercise {
    exerciseLibraryId: string
    name: string
    sets?: number
    reps?: number
    holdSeconds?: number
    frequencyPerDay?: number
    frequencyPerWeek?: number
    physioNotes: string
    habitInstruction: string
}

// ─── EXERCISE BROWSER ────────────────────────────────────────
function ExerciseBrowser({
    onSelect, onClose,
}: { onSelect: (ex: ExerciseLibraryItem) => void; onClose: () => void }) {
    const [search, setSearch] = useState('')
    const [bodyFilter, setBodyFilter] = useState('')

    const { data, isLoading } = useQuery({
        queryKey: ['exercise-library', search, bodyFilter],
        queryFn: async () => {
            const res = await api.get('/exercises', {
                params: {
                    search: search || undefined,
                    bodyRegion: bodyFilter || undefined,
                    limit: 40,
                },
            })
            return res.data
        },
    })

    const exercises: ExerciseLibraryItem[] = data?.data ?? []

    const BODY_FILTERS = [
        '', 'Low back', 'Neck', 'Shoulder', 'Knee', 'Hip', 'Ankle',
        'Upper limb', 'Lower limb', 'Core', 'Balance',
    ]

    return (
        <View style={eb.overlay}>
            <View style={eb.sheet}>
                <View style={eb.header}>
                    <Text style={eb.title}>Exercise library</Text>
                    <TouchableOpacity onPress={onClose}>
                        <X size={22} color={Colors.n400} />
                    </TouchableOpacity>
                </View>

                <TextInput
                    style={eb.search}
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search exercises..."
                    placeholderTextColor={Colors.n400}
                />

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={eb.filterScroll}
                >
                    {BODY_FILTERS.map(f => (
                        <TouchableOpacity
                            key={f}
                            style={[eb.filterChip, bodyFilter === f && eb.filterChipOn]}
                            onPress={() => setBodyFilter(f)}
                        >
                            <Text style={[eb.filterText, bodyFilter === f && eb.filterTextOn]}>
                                {f || 'All'}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                <FlatList
                    data={exercises}
                    keyExtractor={ex => ex.id}
                    contentContainerStyle={eb.list}
                    ListEmptyComponent={
                        <View style={eb.empty}>
                            <Text style={eb.emptyText}>
                                {isLoading ? 'Loading...' : 'No exercises found'}
                            </Text>
                        </View>
                    }
                    renderItem={({ item: ex }) => (
                        <TouchableOpacity
                            style={eb.exCard}
                            onPress={() => onSelect(ex)}
                            activeOpacity={0.8}
                        >
                            <View style={eb.exCardTop}>
                                <Text style={eb.exName}>{ex.name}</Text>
                                {ex.videoUrl && (
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                        <Video size={14} color={Colors.success} />
                                        <Badge label="Video" variant="success" />
                                    </View>
                                )}
                            </View>
                            {ex.description && (
                                <Text style={eb.exDesc} numberOfLines={2}>{ex.description}</Text>
                            )}
                            <View style={eb.exRegions}>
                                {ex.bodyRegions.slice(0, 3).map(r => (
                                    <View key={r} style={eb.regionChip}>
                                        <Text style={eb.regionText}>{r}</Text>
                                    </View>
                                ))}
                            </View>
                        </TouchableOpacity>
                    )}
                />
            </View>
        </View>
    )
}
const eb = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
    sheet: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: Radius.xl,
        borderTopRightRadius: Radius.xl,
        height: '85%',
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
    search: {
        margin: Spacing.xl,
        padding: Spacing.md,
        borderWidth: 1.5,
        borderColor: Colors.n300,
        borderRadius: Radius.md,
        fontSize: FontSize.base,
        color: Colors.n900,
        backgroundColor: Colors.white,
    },
    filterScroll: { paddingLeft: Spacing.xl, marginBottom: Spacing.md, maxHeight: 44 },
    filterChip: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
        borderRadius: Radius.full,
        borderWidth: 1.5,
        borderColor: Colors.n200,
        marginRight: Spacing.sm,
    },
    filterChipOn: { backgroundColor: Colors.p500, borderColor: Colors.p500 },
    filterText: { fontSize: FontSize.sm, color: Colors.n600, fontWeight: FontWeight.medium },
    filterTextOn: { color: Colors.white },
    list: { padding: Spacing.xl, gap: Spacing.md },
    empty: { alignItems: 'center', padding: Spacing.xxl },
    emptyText: { color: Colors.n400 },
    exCard: {
        padding: Spacing.lg,
        borderWidth: 1.5,
        borderColor: Colors.n200,
        borderRadius: Radius.lg,
        backgroundColor: Colors.white,
        gap: Spacing.sm,
        ...Shadow.sm,
    },
    exCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    exName: { flex: 1, fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.n900 },
    exDesc: { fontSize: FontSize.sm, color: Colors.n500, lineHeight: 20 },
    exRegions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
    regionChip: {
        backgroundColor: Colors.p50,
        borderRadius: Radius.full,
        paddingHorizontal: Spacing.sm,
        paddingVertical: 2,
        borderWidth: 1,
        borderColor: Colors.p200,
    },
    regionText: { fontSize: 11, color: Colors.p700, fontWeight: FontWeight.medium },
})

// ─── PRESCRIBED EXERCISE EDITOR ──────────────────────────────
function PrescribedCard({
    exercise, index, onChange, onRemove, patientAnchorHabit,
}: {
    exercise: PrescribedExercise
    index: number
    onChange: (field: keyof PrescribedExercise, val: any) => void
    onRemove: () => void
    patientAnchorHabit: string | null
}) {
    return (
        <Card style={pc.card} elevated>
            <View style={pc.header}>
                <View style={pc.badge}>
                    <Text style={pc.badgeText}>{index + 1}</Text>
                </View>
                <Text style={pc.name} numberOfLines={1}>{exercise.name}</Text>
                <TouchableOpacity onPress={onRemove} style={pc.removeBtn}>
                    <X size={20} color={Colors.danger} />
                </TouchableOpacity>
            </View>

            {/* Sets / Reps / Hold */}
            <View style={pc.prescRow}>
                <View style={pc.prescField}>
                    <Text style={pc.prescLabel}>Sets</Text>
                    <TextInput
                        style={pc.prescInput}
                        value={exercise.sets?.toString() ?? ''}
                        onChangeText={v => onChange('sets', v ? parseInt(v) : undefined)}
                        placeholder="3"
                        keyboardType="numeric"
                        placeholderTextColor={Colors.n400}
                    />
                </View>
                <View style={pc.prescField}>
                    <Text style={pc.prescLabel}>Reps</Text>
                    <TextInput
                        style={pc.prescInput}
                        value={exercise.reps?.toString() ?? ''}
                        onChangeText={v => onChange('reps', v ? parseInt(v) : undefined)}
                        placeholder="10"
                        keyboardType="numeric"
                        placeholderTextColor={Colors.n400}
                    />
                </View>
                <View style={pc.prescField}>
                    <Text style={pc.prescLabel}>Hold (sec)</Text>
                    <TextInput
                        style={pc.prescInput}
                        value={exercise.holdSeconds?.toString() ?? ''}
                        onChangeText={v => onChange('holdSeconds', v ? parseInt(v) : undefined)}
                        placeholder="0"
                        keyboardType="numeric"
                        placeholderTextColor={Colors.n400}
                    />
                </View>
                <View style={pc.prescField}>
                    <Text style={pc.prescLabel}>/week</Text>
                    <TextInput
                        style={pc.prescInput}
                        value={exercise.frequencyPerWeek?.toString() ?? ''}
                        onChangeText={v => onChange('frequencyPerWeek', v ? parseInt(v) : undefined)}
                        placeholder="5"
                        keyboardType="numeric"
                        placeholderTextColor={Colors.n400}
                    />
                </View>
            </View>

            {/* Habit anchor */}
            <View style={pc.habitSection}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginBottom: Spacing.xs }}>
                    <AlarmClock size={14} color={Colors.n600} />
                    <Text style={[pc.habitLabel, { marginBottom: 0 }]}>Micro-habit anchor</Text>
                </View>
                {patientAnchorHabit && (
                    <TouchableOpacity
                        style={pc.habitSuggest}
                        onPress={() => onChange('habitInstruction', `Do this exercise ${patientAnchorHabit.toLowerCase()}`)}
                    >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
                            <Lightbulb size={12} color={'#92400e'} />
                            <Text style={pc.habitSuggestText}>
                                Use patient's habit: "{patientAnchorHabit}"
                            </Text>
                        </View>
                    </TouchableOpacity>
                )}
                <TextInput
                    style={pc.habitInput}
                    value={exercise.habitInstruction}
                    onChangeText={v => onChange('habitInstruction', v)}
                    placeholder="e.g. Do this exercise after your morning prayers"
                    placeholderTextColor={Colors.n400}
                    multiline
                />
            </View>

            {/* Physio notes */}
            <View style={pc.notesSection}>
                <Text style={pc.habitLabel}>Notes for patient</Text>
                <TextInput
                    style={pc.notesInput}
                    value={exercise.physioNotes}
                    onChangeText={v => onChange('physioNotes', v)}
                    placeholder="e.g. Keep your back straight. Stop if pain increases. Progress to 3 sets next week."
                    placeholderTextColor={Colors.n400}
                    multiline
                />
            </View>
        </Card>
    )
}
const pc = StyleSheet.create({
    card: { padding: Spacing.xl },
    header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.lg },
    badge: {
        width: 30, height: 30,
        borderRadius: 15,
        backgroundColor: Colors.p500,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    badgeText: { color: Colors.white, fontWeight: FontWeight.bold, fontSize: FontSize.sm },
    name: { flex: 1, fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.n900 },
    removeBtn: { padding: Spacing.xs },
    removeText: { color: Colors.danger, fontSize: FontSize.lg },

    prescRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.lg },
    prescField: { flex: 1 },
    prescLabel: { fontSize: 10, fontWeight: '700', color: Colors.n500, textTransform: 'uppercase', marginBottom: 4 },
    prescInput: {
        borderWidth: 1.5,
        borderColor: Colors.n300,
        borderRadius: Radius.md,
        padding: Spacing.sm,
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        color: Colors.p500,
        textAlign: 'center',
        backgroundColor: Colors.p50,
    },

    habitSection: { gap: Spacing.xs, marginBottom: Spacing.md },
    habitLabel: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.n600, textTransform: 'uppercase', letterSpacing: 0.5 },
    habitSuggest: {
        backgroundColor: Colors.warningBg,
        borderRadius: Radius.sm,
        padding: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.warning,
    },
    habitSuggestText: { fontSize: FontSize.xs, color: '#92400e' },
    habitInput: {
        borderWidth: 1.5,
        borderColor: Colors.n300,
        borderRadius: Radius.md,
        padding: Spacing.md,
        fontSize: FontSize.sm,
        color: Colors.n900,
        backgroundColor: Colors.white,
        minHeight: 60,
    },

    notesSection: { gap: Spacing.xs },
    notesInput: {
        borderWidth: 1.5,
        borderColor: Colors.n200,
        borderRadius: Radius.md,
        padding: Spacing.md,
        fontSize: FontSize.sm,
        color: Colors.n900,
        backgroundColor: Colors.n50,
        minHeight: 70,
    },
})

// ─── MAIN SCREEN ─────────────────────────────────────────────
export default function ProgramNew() {
    const { patientId } = useLocalSearchParams<{ patientId: string }>()
    const queryClient = useQueryClient()

    const [showBrowser, setShowBrowser] = useState(false)
    const [prescribedExercises, setPrescribedExercises] = useState<PrescribedExercise[]>([])
    const [programTitle, setProgramTitle] = useState('Home Exercise Program')
    const [saveError, setSaveError] = useState<string | null>(null)
    const [replaceExisting, setReplaceExisting] = useState(true)


    // Get patient profile for anchor habit
    const { data: patientRecord } = useQuery({
        queryKey: ['patient-record', patientId],
        queryFn: async () => (await api.get(`/physio/patients/${patientId}`)).data,
        enabled: !!patientId,
    })
    const anchorHabit = patientRecord?.profile?.anchorHabit ?? null

    const MAX_EXERCISES = 3

    const addExercise = (ex: ExerciseLibraryItem) => {
        if (prescribedExercises.length >= MAX_EXERCISES) {
            Alert.alert('Maximum 3 exercises', 'Research shows patients are most compliant with 2–3 exercises per program. Remove one before adding another.')
            return
        }
        setPrescribedExercises(prev => [...prev, {
            exerciseLibraryId: ex.id,
            name: ex.name,
            sets: 3,
            reps: 10,
            holdSeconds: undefined,
            frequencyPerWeek: 5,
            physioNotes: '',
            habitInstruction: anchorHabit
                ? `Do this exercise ${anchorHabit.toLowerCase()}`
                : '',
        }])
        setShowBrowser(false)
    }

    const updateExercise = (
        index: number,
        field: keyof PrescribedExercise,
        val: any
    ) => {
        setPrescribedExercises(prev =>
            prev.map((ex, i) => i === index ? { ...ex, [field]: val } : ex)
        )
    }

    const removeExercise = (index: number) => {
        if (Platform.OS === 'web') {
            if (window.confirm(`Remove "${prescribedExercises[index].name}" from this program?`)) {
                setPrescribedExercises(prev => prev.filter((_, i) => i !== index))
            }
        } else {
            Alert.alert(
                'Remove exercise?',
                `Remove "${prescribedExercises[index].name}" from this program?`,
                [
                    { text: 'Cancel', style: 'cancel' },
                    {
                        text: 'Remove', style: 'destructive',
                        onPress: () => setPrescribedExercises(prev => prev.filter((_, i) => i !== index))
                    },
                ]
            )
        }
    }

    const saveMutation = useMutation({
        mutationFn: async () =>
            api.post('/physio/home-programs', {
                patientId,
                title: programTitle,
                replaceExisting,
                exercises: prescribedExercises.map((ex, i) => ({
                    exerciseLibraryId: ex.exerciseLibraryId,
                    sets: ex.sets,
                    reps: ex.reps,
                    holdSeconds: ex.holdSeconds,
                    frequencyPerWeek: ex.frequencyPerWeek,
                    physioNotes: ex.physioNotes,
                    habitInstruction: ex.habitInstruction,
                    habitAnchor: anchorHabit,
                    orderIndex: i,
                })),
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patient-record', patientId] })
            queryClient.invalidateQueries({ queryKey: ['patient-compliance', patientId] })
            // Navigate back to patient detail — the Program tab's refreshed
            // query shows the new program as visual confirmation.
            router.back()
        },
        onError: (err: any) => {
            setSaveError(err?.response?.data?.message ?? 'Could not save. Please try again.')
        },
    })

    const onSave = () => {
        if (prescribedExercises.length === 0) {
            setSaveError('Add at least one exercise before saving.')
            return
        }
        setSaveError(null)
        saveMutation.mutate()
    }

    return (
        <SafeAreaView style={styles.safe}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => setReplaceExisting(!replaceExisting)}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                        <View style={[styles.checkbox, replaceExisting && styles.checkboxOn]}>
                            {replaceExisting && <Check size={14} color={Colors.white} />}
                        </View>
                        <Text style={styles.checkboxLabel}>
                            Replace existing program{'\n'}
                            <Text style={styles.checkboxSub}>
                                Uncheck to add this alongside existing programs
                            </Text>
                        </Text>
                    </View>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Home Program</Text>
                <TouchableOpacity
                    onPress={onSave}
                    style={[styles.saveBtn, prescribedExercises.length === 0 && styles.saveBtnDisabled]}
                    disabled={prescribedExercises.length === 0 || saveMutation.isPending}
                >
                    <Text style={styles.saveBtnText}>
                        {saveMutation.isPending ? 'Saving…' : 'Send'}
                    </Text>
                </TouchableOpacity>
            </View>

            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                {/* Patient anchor habit info */}
                {anchorHabit && (
                    <View style={styles.habitBanner}>
                        <AlarmClock size={24} color={Colors.warning} style={styles.habitBannerIcon} />
                        <View style={styles.habitBannerText}>
                            <Text style={styles.habitBannerTitle}>Patient's anchor habit</Text>
                            <Text style={styles.habitBannerValue}>"{anchorHabit}"</Text>
                            <Text style={styles.habitBannerSub}>
                                Exercises will be anchored to this habit automatically
                            </Text>
                        </View>
                    </View>
                )}

                {/* Program title */}
                <View style={styles.titleSection}>
                    <Text style={styles.fieldLabel}>Program title</Text>
                    <TextInput
                        style={styles.titleInput}
                        value={programTitle}
                        onChangeText={setProgramTitle}
                        placeholder="e.g. Lumbar stabilisation program"
                        placeholderTextColor={Colors.n400}
                    />
                </View>

                {/* Max exercises info */}
                <Card style={styles.maxInfo}>
                    <View style={styles.maxInfoRow}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
                            <ClipboardList size={14} color={Colors.n800} />
                            <Text style={styles.maxInfoText}>
                                Maximum 3 exercises per program
                            </Text>
                        </View>
                        <Text style={[
                            styles.maxInfoCount,
                            prescribedExercises.length === MAX_EXERCISES && styles.maxInfoCountFull,
                        ]}>
                            {prescribedExercises.length}/{MAX_EXERCISES}
                        </Text>
                    </View>
                    <Text style={styles.maxInfoSub}>
                        Research shows patients are most compliant with 2–3 focused exercises.
                        Simpler programs have better adherence.
                    </Text>
                </Card>

                {/* Prescribed exercises */}
                {prescribedExercises.length > 0 && (
                    <View style={styles.exerciseList}>
                        {prescribedExercises.map((ex, i) => (
                            <PrescribedCard
                                key={ex.exerciseLibraryId + i}
                                exercise={ex}
                                index={i}
                                onChange={(field, val) => updateExercise(i, field, val)}
                                onRemove={() => removeExercise(i)}
                                patientAnchorHabit={anchorHabit}
                            />
                        ))}
                    </View>
                )}

                {/* Add exercise button */}
                {prescribedExercises.length < MAX_EXERCISES && (
                    <TouchableOpacity
                        style={styles.addBtn}
                        onPress={() => setShowBrowser(true)}
                        activeOpacity={0.8}
                    >
                        <Plus size={32} color={Colors.p500} />
                        <View>
                            <Text style={styles.addBtnTitle}>Add exercise</Text>
                            <Text style={styles.addBtnSub}>
                                Browse the exercise library
                            </Text>
                        </View>
                    </TouchableOpacity>
                )}

                {/* Empty state */}
                {prescribedExercises.length === 0 && (
                    <View style={styles.empty}>
                        <Dumbbell size={48} color={Colors.n400} />
                        <Text style={styles.emptyTitle}>No exercises yet</Text>
                        <Text style={styles.emptyBody}>
                            Tap the button above to browse the exercise library and add up to 3 exercises.
                        </Text>
                    </View>
                )}

                {/* Preview — what patient will see */}
                {prescribedExercises.length > 0 && (
                    <Card style={styles.previewCard}>
                        <Text style={styles.previewTitle}>What the patient will see</Text>
                        {prescribedExercises.map((ex, i) => (
                            <View key={i} style={styles.previewItem}>
                                <View style={styles.previewNum}>
                                    <Text style={styles.previewNumText}>{i + 1}</Text>
                                </View>
                                <View style={styles.previewInfo}>
                                    <Text style={styles.previewName}>{ex.name}</Text>
                                    <Text style={styles.previewMeta}>
                                        {[
                                            ex.sets && `${ex.sets} sets`,
                                            ex.reps && `${ex.reps} reps`,
                                            ex.holdSeconds && `${ex.holdSeconds}s hold`,
                                            ex.frequencyPerWeek && `${ex.frequencyPerWeek}× / week`,
                                        ].filter(Boolean).join(' · ')}
                                    </Text>
                                    {ex.habitInstruction && (
                                        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.xs, marginTop: 3 }}>
                                            <AlarmClock size={12} color={Colors.warning} style={{ marginTop: 2 }} />
                                            <Text style={[styles.previewHabit, { marginTop: 0, flex: 1 }]}>{ex.habitInstruction}</Text>
                                        </View>
                                    )}
                                </View>
                            </View>
                        ))}
                    </Card>
                )}

                {/* Send button */}
                <Button
                    label={`Send program to patient`}
                    onPress={onSave}
                    loading={saveMutation.isPending}
                    disabled={prescribedExercises.length === 0}
                    size="lg"
                    style={{ marginTop: Spacing.md }}
                />

                <Text style={styles.sendNote}>
                    The patient will see these exercises immediately in their app.
                    Reminders will be sent automatically at their preferred time of day.
                </Text>

            </ScrollView>

            {/* Exercise browser modal */}
            <Modal visible={showBrowser} animationType="slide" transparent>
                <ExerciseBrowser
                    onSelect={addExercise}
                    onClose={() => setShowBrowser(false)}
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
    backBtn: { paddingRight: Spacing.md },
    backText: { color: Colors.n400, fontSize: FontSize.sm },
    headerTitle: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.white },
    saveBtn: {
        backgroundColor: Colors.p500,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.xs,
        borderRadius: Radius.full,
    },
    saveBtnDisabled: { backgroundColor: Colors.n600 },
    saveBtnText: { color: Colors.white, fontSize: FontSize.sm, fontWeight: FontWeight.bold },

    scroll: { flexGrow: 1, padding: Spacing.xl, paddingBottom: 80, gap: Spacing.lg },

    habitBanner: {
        flexDirection: 'row',
        gap: Spacing.md,
        backgroundColor: Colors.warningBg,
        borderRadius: Radius.lg,
        padding: Spacing.xl,
        borderWidth: 1,
        borderColor: Colors.warning,
    },
    habitBannerIcon: { fontSize: 24, flexShrink: 0 },
    habitBannerText: { flex: 1 },
    habitBannerTitle: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.warning, textTransform: 'uppercase', letterSpacing: 0.5 },
    habitBannerValue: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.n800, marginTop: 3 },
    habitBannerSub: { fontSize: FontSize.xs, color: Colors.n600, marginTop: 3 },

    titleSection: { gap: Spacing.xs },
    fieldLabel: {
        fontSize: FontSize.xs,
        fontWeight: '700',
        color: Colors.n600,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    titleInput: {
        borderWidth: 1.5,
        borderColor: Colors.n300,
        borderRadius: Radius.md,
        padding: Spacing.md,
        fontSize: FontSize.base,
        fontWeight: FontWeight.semibold,
        color: Colors.n900,
        backgroundColor: Colors.white,
    },

    maxInfo: { padding: Spacing.lg, gap: Spacing.xs },
    maxInfoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    maxInfoText: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.n800 },
    maxInfoCount: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.p500 },
    maxInfoCountFull: { color: Colors.warning },
    maxInfoSub: { fontSize: FontSize.xs, color: Colors.n500, lineHeight: 18 },

    exerciseList: { gap: Spacing.md },

    addBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.lg,
        backgroundColor: Colors.white,
        borderRadius: Radius.xl,
        borderWidth: 2,
        borderColor: Colors.p500,
        borderStyle: 'dashed',
        padding: Spacing.xl,
        ...Shadow.sm,
    },
    addBtnIcon: { fontSize: 32, color: Colors.p500 },
    addBtnTitle: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.p500 },
    addBtnSub: { fontSize: FontSize.xs, color: Colors.n400, marginTop: 3 },

    empty: { alignItems: 'center', paddingVertical: Spacing.xxxl, gap: Spacing.md },
    emptyIcon: { fontSize: 48 },
    emptyTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n700 },
    emptyBody: { fontSize: FontSize.sm, color: Colors.n400, textAlign: 'center', lineHeight: 22 },

    previewCard: { padding: Spacing.xl, gap: Spacing.md },
    previewTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.n700, marginBottom: Spacing.xs },
    previewItem: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
    previewNum: {
        width: 28, height: 28,
        borderRadius: 14,
        backgroundColor: Colors.p50,
        borderWidth: 1,
        borderColor: Colors.p200,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        marginTop: 2,
    },
    previewNumText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.p700 },
    previewInfo: { flex: 1 },
    previewName: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.n900 },
    previewMeta: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3 },
    previewHabit: { fontSize: FontSize.xs, color: Colors.warning, marginTop: 3 },

    sendNote: {
        fontSize: FontSize.xs,
        color: Colors.n400,
        textAlign: 'center',
        lineHeight: 18,
    },

    errorBox: {
        backgroundColor: Colors.dangerBg ?? '#FEE2E2',
        borderRadius: Radius.md,
        padding: Spacing.md,
        marginBottom: Spacing.md,
    },
    errorText: {
        color: Colors.danger,
        fontSize: FontSize.sm,
        fontWeight: FontWeight.semibold,
        textAlign: 'center',
    },

    checkbox: {
        width: 20,
        height: 20,
        borderRadius: 4,
        borderWidth: 2,
        borderColor: Colors.p300,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.white,
    },
    checkboxOn: {
        backgroundColor: Colors.p600,
        borderColor: Colors.p600,
    },
    checkboxLabel: {
        fontSize: FontSize.sm,
        color: Colors.n900,
        fontWeight: FontWeight.semibold,
        lineHeight: 20,
    },
    checkboxSub: {
        fontSize: FontSize.xs,
        color: Colors.n500,
        fontWeight: FontWeight.regular,
    },
})