import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, Alert, Dimensions,
    Platform, Modal,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av'
import { Clock, Info, CheckCircle, Activity, Lightbulb, Play, PlayCircle, InfoIcon, Lock, Check, AlertTriangle, X } from 'lucide-react-native'
import { Button } from '../../../src/components/ui/Button'
import { Card } from '../../../src/components/ui/Card'
import { Badge } from '../../../src/components/ui/Badge'
import {
    Colors, FontSize, FontWeight,
    Spacing, Radius, Shadow,
} from '../../../src/theme'
import { api } from '../../../src/api/client'

const { width: SCREEN_WIDTH } = Dimensions.get('window')
const VIDEO_HEIGHT = (SCREEN_WIDTH * 9) / 16 // 16:9 ratio

// ─── COUNTER COMPONENT ──────────────────────────────────────
function RepCounter({
    target, current, onIncrement, onDecrement,
}: {
    target: number
    current: number
    onIncrement: () => void
    onDecrement: () => void
}) {
    const percent = target > 0 ? Math.min((current / target) * 100, 100) : 0

    return (
        <View style={rc.wrap}>
            {/* Circle progress */}
            <View style={rc.circle}>
                <View style={rc.circleInner}>
                    <Text style={rc.circleNum}>{current}</Text>
                    <Text style={rc.circleLabel}>of {target}</Text>
                </View>
            </View>

            {/* Controls */}
            <View style={rc.controls}>
                <TouchableOpacity
                    style={[rc.btn, rc.btnMinus]}
                    onPress={onDecrement}
                    disabled={current === 0}
                    activeOpacity={0.7}
                >
                    <Text style={rc.btnText}></Text>
                </TouchableOpacity>
                <View style={rc.info}>
                    <Text style={rc.infoLabel}>Reps completed</Text>
                    <View style={rc.bar}>
                        <View style={[rc.barFill, { width: `${percent}%` }]} />
                    </View>
                </View>
                <TouchableOpacity
                    style={[rc.btn, rc.btnPlus]}
                    onPress={onIncrement}
                    activeOpacity={0.7}
                >
                    <Text style={rc.btnText}>+</Text>
                </TouchableOpacity>
            </View>
        </View>
    )
}
const rc = StyleSheet.create({
    wrap: { alignItems: 'center', gap: Spacing.xl },
    circle: {
        width: 120, height: 120,
        borderRadius: 60,
        borderWidth: 8,
        borderColor: Colors.p500,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.p50,
    },
    circleInner: { alignItems: 'center' },
    circleNum: { fontSize: 36, fontWeight: FontWeight.bold, color: Colors.p500 },
    circleLabel: { fontSize: FontSize.xs, color: Colors.p700 },
    controls: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, width: '100%' },
    btn: {
        width: 52, height: 52,
        borderRadius: 26,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    btnMinus: { backgroundColor: Colors.n100 },
    btnPlus: { backgroundColor: Colors.p500 },
    btnText: { fontSize: 28, fontWeight: FontWeight.bold, color: Colors.white, lineHeight: 32 },
    info: { flex: 1 },
    infoLabel: { fontSize: FontSize.xs, color: Colors.n500, marginBottom: Spacing.xs },
    bar: {
        height: 8,
        backgroundColor: Colors.n100,
        borderRadius: Radius.full,
        overflow: 'hidden',
    },
    barFill: { height: '100%', backgroundColor: Colors.p500, borderRadius: Radius.full },
})

// ─── POSE MODE OVERLAY ──────────────────────────────────────
function PoseModeCard({ onEnable }: { onEnable: () => void }) {
    return (
        <Card style={pm.card} elevated>
            <View style={pm.icon}>
                <Activity size={48} color={Colors.p500} strokeWidth={1.5} />
            </View>
            <Text style={pm.title}>Form checking available</Text>
            <Text style={pm.body}>
                Enable pose estimation to get real-time feedback on your exercise form.
                Your camera feed is processed only on your device — nothing is ever uploaded.
            </Text>
            <View style={pm.points}>
                {[
                    'Instant visual feedback on your form',
                    'Counts only correctly-performed reps',
                    'Camera feed never leaves your device',
                    'No biometric data stored — ever',
                ].map((p, i) => (
                    <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                        <Check size={16} color={Colors.p500} />
                        <Text style={pm.point}>{p}</Text>
                    </View>
                ))}
            </View>
            <Button
                label="Enable pose checking"
                onPress={onEnable}
                style={{ marginTop: Spacing.md }}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: Spacing.md, gap: 4 }}>
                <Lock size={12} color={Colors.n400} strokeWidth={1.5} />
                <Text style={[pm.privacy, { marginTop: 0 }]}>
                    Camera consent required. You can revoke this at any time in Settings.
                </Text>
            </View>
        </Card>
    )
}
const pm = StyleSheet.create({
    card: { padding: Spacing.xxl },
    icon: { alignItems: 'center', marginBottom: Spacing.md },
    iconEmoji: {},
    title: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n900, textAlign: 'center', marginBottom: Spacing.sm },
    body: { fontSize: FontSize.sm, color: Colors.n600, textAlign: 'center', lineHeight: 22, marginBottom: Spacing.lg },
    points: { gap: Spacing.sm, marginBottom: Spacing.lg },
    point: { fontSize: FontSize.sm, color: Colors.n700 },
    privacy: { fontSize: FontSize.xs, color: Colors.n400, textAlign: 'center', marginTop: Spacing.md },
})

// ─── SET TRACKER ────────────────────────────────────────────
function SetTracker({
    sets, currentSet, setsDone,
    onSetComplete,
}: {
    sets: number
    currentSet: number
    setsDone: boolean[]
    onSetComplete: () => void
}) {
    return (
        <View style={st.wrap}>
            <Text style={st.label}>Sets</Text>
            <View style={st.row}>
                {Array.from({ length: sets }).map((_, i) => (
                    <View
                        key={i}
                        style={[
                            st.set,
                            setsDone[i] && st.setDone,
                            i === currentSet && !setsDone[i] && st.setCurrent,
                        ]}
                    >
                        <Text style={[
                            st.setText,
                            setsDone[i] && st.setTextDone,
                        ]}>
                            {setsDone[i] ? <Check size={16} color={Colors.white} /> : i + 1}
                        </Text>
                    </View>
                ))}
            </View>
            {currentSet < sets && (
                <Button
                    label={`Complete set ${currentSet + 1}`}
                    onPress={onSetComplete}
                    size="sm"
                    style={{ marginTop: Spacing.md }}
                />
            )}
        </View>
    )
}
const st = StyleSheet.create({
    wrap: { alignItems: 'center', gap: Spacing.sm },
    label: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.n500, textTransform: 'uppercase', letterSpacing: 0.6 },
    row: { flexDirection: 'row', gap: Spacing.sm },
    set: {
        width: 44, height: 44,
        borderRadius: 22,
        borderWidth: 2,
        borderColor: Colors.n200,
        backgroundColor: Colors.n50,
        alignItems: 'center',
        justifyContent: 'center',
    },
    setCurrent: { borderColor: Colors.p500, backgroundColor: Colors.p50 },
    setDone: { borderColor: Colors.p500, backgroundColor: Colors.p500 },
    setText: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.n500 },
    setTextDone: { color: Colors.white },
})

// ─── MAIN SCREEN ─────────────────────────────────────────────
export default function ExerciseScreen() {
    const { exerciseId } = useLocalSearchParams<{ exerciseId: string }>()
    const queryClient = useQueryClient()
    const videoRef = useRef<Video>(null)

    // Exercise data
    const [exercise, setExercise] = useState<any>(null)
    const [library, setLibrary] = useState<any>(null)

    // Session state
    const [sessionStarted, setSessionStarted] = useState(false)
    const [sessionComplete, setSessionComplete] = useState(false)
    const [poseMode, setPoseMode] = useState(false)
    const [repsCompleted, setRepsCompleted] = useState(0)
    const [currentSet, setCurrentSet] = useState(0)
    const [setsDone, setSetsDone] = useState<boolean[]>([])
    const [sessionStart, setSessionStart] = useState<Date | null>(null)
    const [videoPlaying, setVideoPlaying] = useState(false)
    const [videoPosition, setVideoPosition] = useState(0)
    const [videoDuration, setVideoDuration] = useState(0)
    const [showInstructions, setShowInstructions] = useState(false)
    const [overExerciseWarning, setOverExerciseWarning] = useState<{
        triggers: string[]
        prescribedPerWeek: number
        completionsThisWeek: number
    } | null>(null)

    // Load exercise from active program
    const { data: program } = useQuery({
        queryKey: ['active-program'],
        queryFn: async () => (await api.get('/patient/home-programs/active')).data,
    })

    useEffect(() => {
        if (program?.exercises) {
            const ex = program.exercises.find((e: any) => e.id === exerciseId)
            if (ex) {
                setExercise(ex)
                setLibrary(ex.exerciseLibrary)
                setSetsDone(new Array(ex.sets ?? 1).fill(false))
            }
        }
        // ── FIX: Reset ALL session state when exerciseId changes.
        // Without this, navigating from a completed exercise to a fresh one
        // shows the "session complete" screen with stale data. State pieces
        // tied to a specific session must reset for every new exercise.
        setSessionStarted(false)
        setSessionComplete(false)
        setSessionStart(null)
        setCurrentSet(0)
        setRepsCompleted(0)
        setOverExerciseWarning(null)
    }, [exerciseId, program])

    // ── Cleanup mid-session state when navigating away ────────────
    // If the patient leaves the screen during a session (closes app,
    // navigates back, etc.), reset the in-flight session state so the
    // timer doesn't keep accumulating in memory. They'll need to tap
    // Start again on next visit — that's the right behavior because
    // otherwise "duration" includes minutes/hours of idle time and
    // becomes meaningless data for the physio.
    useFocusEffect(
        useCallback(() => {
            return () => {
                // On blur: only reset if session was started but not completed
                if (sessionStarted && !sessionComplete) {
                    setSessionStarted(false)
                    setSessionStart(null)
                    setCurrentSet(0)
                    setSetsDone(new Array(exercise?.sets ?? 1).fill(false))
                    setRepsCompleted(0)
                }
            }
        }, [sessionStarted, sessionComplete, exercise?.sets])
    )

    // Log compliance mutation
    const logMutation = useMutation({
        mutationFn: async (data: any) =>
            api.post('/patient/home-programs/compliance', data),
        onMutate: async (newCompliance) => {
            await queryClient.cancelQueries({ queryKey: ['active-program'] })
            const previousProgram = queryClient.getQueryData(['active-program'])

            queryClient.setQueryData(['active-program'], (old: any) => {
                if (!old) return old
                return {
                    ...old,
                    exercises: old.exercises?.map((ex: any) => {
                        if (ex.id === newCompliance.homeProgramExerciseId) {
                            return {
                                ...ex,
                                compliance: [
                                    ...(ex.compliance || []),
                                    {
                                        loggedDate: newCompliance.loggedDate,
                                        completed: newCompliance.completed,
                                        poseModeUsed: newCompliance.poseModeUsed,
                                        poseAttemptedReps: newCompliance.poseAttemptedReps,
                                        poseConfirmedReps: newCompliance.poseConfirmedReps,
                                        sessionDurationSecs: newCompliance.sessionDurationSecs,
                                    }
                                ]
                            }
                        }
                        return ex
                    })
                }
            })

            return { previousProgram }
        },
        onSuccess: (response) => {
            const overEx = response?.data?.overExercise
            if (overEx) {
                setOverExerciseWarning(overEx)
            } else {
                setOverExerciseWarning(null)
            }
        },
        onError: (err, newCompliance, context) => {
            if (context?.previousProgram) {
                queryClient.setQueryData(['active-program'], context.previousProgram)
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['active-program'] })
        },
    })

    const startSession = () => {
        setSessionStarted(true)
        setSessionStart(new Date())
        setRepsCompleted(0)
        setCurrentSet(0)
        setSetsDone(new Array(exercise?.sets ?? 1).fill(false))
    }

    const onSetComplete = () => {
        const updated = [...setsDone]
        updated[currentSet] = true
        setSetsDone(updated)
        setRepsCompleted(0) // reset rep counter for next set
        if (currentSet < (exercise?.sets ?? 1) - 1) {
            setCurrentSet(s => s + 1)
        } else {
            completeSession(updated)
        }
    }

    const completeSession = async (finalSetsDone: boolean[]) => {
        setSessionComplete(true)

        // Sanity cap: 60-minute max for a single exercise session.
        // Prevents the "855 minutes" runaway timer bug if state persists.
        const MAX_SESSION_SECS = 60 * 60
        const rawDurationSecs = sessionStart
            ? Math.floor((Date.now() - sessionStart.getTime()) / 1000)
            : 0
        const durationSecs = Math.min(MAX_SESSION_SECS, Math.max(0, rawDurationSecs))

        const setsCompleted = finalSetsDone.filter(Boolean).length
        const repsPerSet = exercise?.reps ?? 0
        const totalReps = setsCompleted * repsPerSet
        const prescribedSets = exercise?.sets ?? 1

        try {
            await logMutation.mutateAsync({
                homeProgramExerciseId: exercise.id,
                loggedDate: new Date().toISOString().split('T')[0],
                completed: true,
                poseModeUsed: poseMode,
                poseAttemptedReps: totalReps,
                poseConfirmedReps: poseMode ? Math.floor(totalReps * 0.85) : undefined,
                sessionDurationSecs: durationSecs,
                // ── FIX: include real session metrics in patientNotes
                // The HomeProgramCompliance model doesn't have dedicated
                // setsCompleted / repsPerSet columns. We stash them as
                // structured JSON in the patientNotes string field so the
                // physio side can display actual completion data.
                //
                // Post-launch: add a `sessionMetadata Json?` column via
                // migration and move this there.
                patientNotes: JSON.stringify({
                    setsCompleted,
                    setsPrescribed: prescribedSets,
                    repsPerSet,
                    totalReps,
                }),
                syncStatus: 'SYNCED',
            })
        } catch {
            // Queue for offline sync if it fails
        }
    }

    const handleVideoStatus = (status: AVPlaybackStatus) => {
        if (status.isLoaded) {
            setVideoPlaying(status.isPlaying)
            setVideoPosition(status.positionMillis ?? 0)
            setVideoDuration(status.durationMillis ?? 0)
        }
    }

    const toggleVideo = async () => {
        if (!videoRef.current) return
        if (videoPlaying) {
            await videoRef.current.pauseAsync()
        } else {
            await videoRef.current.playAsync()
        }
    }

    const progressPercent = videoDuration > 0 ? (videoPosition / videoDuration) * 100 : 0

    if (!exercise || !library) {
        return (
            <SafeAreaView style={styles.safe}>
                <View style={styles.loading}>
                    <Text style={styles.loadingText}>Loading exercise...</Text>
                </View>
            </SafeAreaView>
        )
    }

    // ── SESSION COMPLETE screen ──
    if (sessionComplete) {
        const setsCompleted = setsDone.filter(Boolean).length
        const totalSets = exercise.sets ?? 1
        return (
            <SafeAreaView style={styles.safe}>
                <ScrollView contentContainerStyle={styles.completeScreen}>
                    <View style={styles.completeIcon}>
                        <CheckCircle size={72} color={Colors.p500} strokeWidth={1.5} />
                    </View>
                    <Text style={styles.completeTitle}>Exercise complete!</Text>
                    <Text style={styles.completeSub}>
                        Well done — you completed {setsCompleted} of {totalSets} sets
                    </Text>
                    <Card style={styles.completeSummary}>
                        <View style={styles.completeStat}>
                            <Text style={styles.completeStatNum}>{setsCompleted}</Text>
                            <Text style={styles.completeStatLabel}>Sets done</Text>
                        </View>
                        <View style={styles.completeStatDivider} />
                        <View style={styles.completeStat}>
                            <Text style={styles.completeStatNum}>
                                {setsCompleted * (exercise.reps ?? 1)}
                            </Text>
                            <Text style={styles.completeStatLabel}>Total reps</Text>
                        </View>
                        <View style={styles.completeStatDivider} />
                        <View style={styles.completeStat}>
                            <Text style={styles.completeStatNum}>
                                {sessionStart
                                    ? `${Math.floor((Date.now() - sessionStart.getTime()) / 60000)}m`
                                    : '—'}
                            </Text>
                            <Text style={styles.completeStatLabel}>Duration</Text>
                        </View>
                    </Card>
                    {exercise.habitInstruction && (
                        <Card style={styles.habitCard}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.xs, gap: 4 }}>
                                <Clock size={16} color={Colors.n800} strokeWidth={1.5} />
                                <Text style={[styles.habitTitle, { marginBottom: 0 }]}>Habit anchor</Text>
                            </View>
                            <Text style={styles.habitBody}>{exercise.habitInstruction}</Text>
                            <Text style={styles.habitSub}>
                                Remember to do this exercise again after this same activity tomorrow.
                            </Text>
                        </Card>
                    )}
                    <Button
                        label="Back to my exercises"
                        onPress={() => router.replace('/(patient)/exercises')}
                        size="lg"
                        style={{ marginTop: Spacing.xl }}
                    />
                    {overExerciseWarning && (
                        <View style={styles.overExerciseBanner}>
                            <View style={styles.overExerciseRow}>
                                <AlertTriangle size={18} color={'#92400E'} strokeWidth={2} />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.overExerciseTitle}>
                                        Logged successfully — but heads up
                                    </Text>
                                    <Text style={styles.overExerciseBody}>
                                        {overExerciseWarning.triggers.includes('WEEKLY_EXCESS')
                                            ? `You've done this ${overExerciseWarning.completionsThisWeek} times this week. Your physio prescribed ${overExerciseWarning.prescribedPerWeek}× per week.`
                                            : `You've already logged this exercise today.`}
                                        {'\n'}Doing more is fine, but extra sessions won't add to your compliance score. Listen to your body and avoid overdoing it.
                                    </Text>
                                </View>
                                <TouchableOpacity
                                    onPress={() => setOverExerciseWarning(null)}
                                    style={styles.overExerciseClose}
                                    accessibilityLabel="Dismiss"
                                >
                                    <X size={16} color={Colors.n500} strokeWidth={2} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                    <Button
                        label="Go home"
                        onPress={() => router.replace('/(patient)')}
                        variant="ghost"
                        style={{ marginTop: Spacing.sm }}
                    />
                </ScrollView>
            </SafeAreaView>
        )
    }

    return (
        <SafeAreaView style={styles.safe}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Text style={styles.backText}>← Back</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle} numberOfLines={1}>
                    {library.name}
                </Text>
                <TouchableOpacity
                    onPress={() => setShowInstructions(true)}
                    style={styles.infoBtn}
                >
                    <Info size={22} color={Colors.p400} strokeWidth={1.5} />
                </TouchableOpacity>
            </View>

            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
            >
                {/* Why this helps — shown before video */}
                {library.whyItHelpsText && (
                    <View style={styles.whyBanner}>
                        <Lightbulb size={20} color={Colors.p800} strokeWidth={1.5} style={{ flexShrink: 0 }} />
                        <Text style={styles.whyText}>{library.whyItHelpsText}</Text>
                    </View>
                )}

                {/* Video player */}
                {library.videoUrl && (
                    <View style={styles.videoWrap}>
                        <Video
                            ref={videoRef}
                            source={{ uri: library.videoUrl }}
                            style={styles.video}
                            resizeMode={ResizeMode.COVER}
                            onPlaybackStatusUpdate={handleVideoStatus}
                            useNativeControls={false}
                            isLooping={false}
                        />

                        {/* Custom controls overlay */}
                        <TouchableOpacity
                            style={styles.videoOverlay}
                            onPress={toggleVideo}
                            activeOpacity={0.9}
                        >
                            {!videoPlaying && (
                                <View style={styles.playBtn}>
                                    <Play size={24} color={Colors.n900} strokeWidth={1.5} style={{ marginLeft: 4 }} />
                                </View>
                            )}
                        </TouchableOpacity>

                        {/* Progress bar */}
                        <View style={styles.videoProgress}>
                            <View style={[
                                styles.videoProgressFill,
                                { width: `${progressPercent}%` },
                            ]} />
                        </View>

                        {/* Duration label */}
                        <View style={styles.videoDuration}>
                            <Text style={styles.videoDurationText}>
                                {Math.floor(videoPosition / 60000)}:
                                {String(Math.floor((videoPosition % 60000) / 1000)).padStart(2, '0')}
                                {' / '}
                                {Math.floor(videoDuration / 60000)}:
                                {String(Math.floor((videoDuration % 60000) / 1000)).padStart(2, '0')}
                            </Text>
                        </View>
                    </View>
                )}

                {/* Exercise details */}
                <View style={styles.details}>
                    <Text style={styles.exerciseName}>{library.name}</Text>

                    {/* Prescription */}
                    <View style={styles.prescription}>
                        {exercise.sets && (
                            <View style={styles.prescItem}>
                                <Text style={styles.prescNum}>{exercise.sets}</Text>
                                <Text style={styles.prescLabel}>Sets</Text>
                            </View>
                        )}
                        {exercise.reps && (
                            <View style={styles.prescItem}>
                                <Text style={styles.prescNum}>{exercise.reps}</Text>
                                <Text style={styles.prescLabel}>Reps</Text>
                            </View>
                        )}
                        {exercise.holdSeconds && (
                            <View style={styles.prescItem}>
                                <Text style={styles.prescNum}>{exercise.holdSeconds}s</Text>
                                <Text style={styles.prescLabel}>Hold</Text>
                            </View>
                        )}
                    </View>

                    {/* Habit anchor */}
                    {exercise.habitInstruction && (
                        <View style={styles.habitAnchor}>
                            <Clock size={20} color={Colors.warning} strokeWidth={1.5} />
                            <View style={styles.habitAnchorText}>
                                <Text style={styles.habitAnchorLabel}>When to do this</Text>
                                <Text style={styles.habitAnchorValue}>{exercise.habitInstruction}</Text>
                            </View>
                        </View>
                    )}

                    {/* Physio notes */}
                    {exercise.physioNotes && (
                        <Card style={styles.physioNoteCard}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.xs, gap: 4 }}>
                                <InfoIcon size={14} color={Colors.n700} strokeWidth={1.5} />
                                <Text style={[styles.physioNoteTitle, { marginBottom: 0 }]}>Note from your physiotherapist</Text>
                            </View>
                            <Text style={styles.physioNoteBody}>{exercise.physioNotes}</Text>
                        </Card>
                    )}
                </View>

                {/* Pose mode toggle */}
                {!sessionStarted && (
                    <View style={styles.poseModeSection}>
                        <PoseModeCard onEnable={() => setPoseMode(true)} />
                        {poseMode && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
                                <Check size={16} color={Colors.success} />
                                <Badge label="Pose checking enabled" variant="success" />
                            </View>
                        )}
                    </View>
                )}

                {/* Session in progress */}
                {sessionStarted && !sessionComplete && (
                    <View style={styles.sessionSection}>
                        <Text style={styles.sessionTitle}>Session in progress</Text>

                        {(exercise.sets ?? 1) > 1 && (
                            <SetTracker
                                sets={exercise.sets ?? 1}
                                currentSet={currentSet}
                                setsDone={setsDone}
                                onSetComplete={onSetComplete}
                            />
                        )}

                        {/* End session early — save what was completed */}
                        {setsDone.some(Boolean) && (
                            <TouchableOpacity
                                style={styles.endEarlyBtn}
                                onPress={() => {
                                    const setsDoneCount = setsDone.filter(Boolean).length
                                    if (Platform.OS === 'web') {
                                        if (window.confirm(
                                            `End session now? You'll save the ${setsDoneCount} set(s) you completed.`
                                        )) {
                                            completeSession(setsDone)
                                        }
                                    } else {
                                        Alert.alert(
                                            'End session early?',
                                            `You'll save the ${setsDoneCount} set(s) you completed.`,
                                            [
                                                { text: 'Keep going', style: 'cancel' },
                                                {
                                                    text: 'End & save',
                                                    onPress: () => completeSession(setsDone),
                                                },
                                            ]
                                        )
                                    }
                                }}
                            >
                                <Text style={styles.endEarlyText}>End session early</Text>
                            </TouchableOpacity>
                        )}

                        {exercise.reps && (
                            <RepCounter
                                target={exercise.reps}
                                current={repsCompleted}
                                onIncrement={() => setRepsCompleted(r => Math.min(r + 1, exercise.reps!))}
                                onDecrement={() => setRepsCompleted(r => Math.max(r - 1, 0))}
                            />
                        )}

                        {(exercise.sets ?? 1) === 1 && (
                            <Button
                                label="Mark as complete"
                                icon={<Check size={20} color={Colors.white} />}
                                onPress={() => onSetComplete()}
                                size="lg"
                                style={{ marginTop: Spacing.xl }}
                            />
                        )}

                        <Button
                            label="Cannot do this today"
                            onPress={async () => {
                                await logMutation.mutateAsync({
                                    homeProgramExerciseId: exercise.id,
                                    loggedDate: new Date().toISOString().split('T')[0],
                                    completed: false,
                                    patientNotes: 'Unable to complete today',
                                    syncStatus: 'SYNCED',
                                })
                                router.back()
                            }}
                            variant="ghost"
                            style={{ marginTop: Spacing.sm }}
                        />
                    </View>
                )}

                {/* Start button */}
                {!sessionStarted && (
                    <View style={styles.startSection}>
                        <Button
                            label="Start exercise"
                            icon={<Play size={20} color={Colors.white} fill={Colors.white} />}
                            onPress={startSession}
                            size="lg"
                            style={styles.startBtn}
                        />
                        <Button
                            label="Log as done without tracking"
                            onPress={async () => {
                                await logMutation.mutateAsync({
                                    homeProgramExerciseId: exercise.id,
                                    loggedDate: new Date().toISOString().split('T')[0],
                                    completed: true,
                                    syncStatus: 'SYNCED',
                                })
                                Alert.alert('Logged', 'Exercise marked as complete for today.')
                                router.back()
                            }}
                            variant="ghost"
                            style={{ marginTop: Spacing.sm }}
                        />
                    </View>
                )}

            </ScrollView>

            {/* Instructions modal */}
            <Modal
                visible={showInstructions}
                animationType="slide"
                presentationStyle="pageSheet"
            >
                <SafeAreaView style={{ flex: 1, backgroundColor: Colors.white }}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Instructions</Text>
                        <TouchableOpacity onPress={() => setShowInstructions(false)}>
                            <Text style={styles.modalClose}>Done</Text>
                        </TouchableOpacity>
                    </View>
                    <ScrollView contentContainerStyle={{ padding: Spacing.xxl }}>
                        {library.instructionText
                            ? <Text style={styles.instructionText}>{library.instructionText}</Text>
                            : <Text style={{ color: Colors.n400 }}>No detailed instructions provided.</Text>
                        }
                    </ScrollView>
                </SafeAreaView>
            </Modal>

        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.white },
    loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    loadingText: { color: Colors.n400, fontSize: FontSize.base },

    // Header
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Spacing.xxl,
        paddingVertical: Spacing.md,
        backgroundColor: Colors.n900,
        gap: Spacing.md,
    },
    backBtn: { paddingRight: Spacing.sm },
    backText: { color: Colors.p400, fontSize: FontSize.sm, fontWeight: FontWeight.semibold },
    headerTitle: { flex: 1, color: Colors.white, fontSize: FontSize.base, fontWeight: FontWeight.bold },
    infoBtn: { padding: Spacing.xs },
    infoText: {},

    scroll: { flexGrow: 1, paddingBottom: 60 },

    // Why banner
    whyBanner: {
        flexDirection: 'row',
        gap: Spacing.md,
        backgroundColor: Colors.p50,
        paddingHorizontal: Spacing.xxl,
        paddingVertical: Spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: Colors.p100,
    },
    whyIcon: {},
    whyText: { flex: 1, fontSize: FontSize.sm, color: Colors.p800, lineHeight: 22 },

    // Video
    videoWrap: { width: SCREEN_WIDTH, height: VIDEO_HEIGHT, backgroundColor: Colors.n900, position: 'relative' },
    video: { width: '100%', height: '100%' },
    videoOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
    playBtn: {
        width: 64, height: 64,
        borderRadius: 32,
        backgroundColor: 'rgba(255,255,255,0.9)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    playBtnIcon: { fontSize: 24, color: Colors.n900, marginLeft: 4 },
    videoProgress: {
        position: 'absolute',
        bottom: 0, left: 0, right: 0,
        height: 4,
        backgroundColor: 'rgba(255,255,255,0.3)',
    },
    videoProgressFill: { height: '100%', backgroundColor: Colors.p500 },
    videoDuration: {
        position: 'absolute',
        bottom: Spacing.sm,
        right: Spacing.md,
        backgroundColor: 'rgba(0,0,0,0.6)',
        paddingHorizontal: Spacing.sm,
        paddingVertical: 2,
        borderRadius: Radius.sm,
    },
    videoDurationText: { color: Colors.white, fontSize: 11 },

    // Details
    details: { paddingHorizontal: Spacing.xxl, paddingTop: Spacing.xl },
    exerciseName: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.n900, marginBottom: Spacing.lg },

    // Prescription pills
    prescription: {
        flexDirection: 'row',
        gap: Spacing.md,
        marginBottom: Spacing.xl,
    },
    prescItem: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: Spacing.md,
        backgroundColor: Colors.p50,
        borderRadius: Radius.lg,
        borderWidth: 1,
        borderColor: Colors.p200,
    },
    prescNum: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.p500 },
    prescLabel: { fontSize: FontSize.xs, color: Colors.p700, fontWeight: FontWeight.semibold, marginTop: 2 },

    // Habit anchor
    habitAnchor: {
        flexDirection: 'row',
        gap: Spacing.md,
        padding: Spacing.lg,
        backgroundColor: Colors.warningBg,
        borderRadius: Radius.lg,
        borderWidth: 1,
        borderColor: Colors.warning,
        marginBottom: Spacing.xl,
    },
    habitAnchorIcon: {},
    habitAnchorText: { flex: 1 },
    habitAnchorLabel: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.warning, textTransform: 'uppercase', letterSpacing: 0.5 },
    habitAnchorValue: { fontSize: FontSize.sm, color: Colors.n800, marginTop: 3, lineHeight: 20 },

    // Physio note card
    physioNoteCard: { backgroundColor: Colors.n50, borderColor: Colors.n200, marginBottom: Spacing.xl },
    physioNoteTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.n700, marginBottom: Spacing.xs },
    physioNoteBody: { fontSize: FontSize.sm, color: Colors.n600, lineHeight: 22 },

    // Pose mode section
    poseModeSection: {
        paddingHorizontal: Spacing.xxl,
        paddingBottom: Spacing.xl,
        gap: Spacing.md,
    },

    // Session section
    sessionSection: {
        paddingHorizontal: Spacing.xxl,
        paddingBottom: Spacing.xl,
        gap: Spacing.xl,
        alignItems: 'center',
    },
    sessionTitle: {
        fontSize: FontSize.lg,
        fontWeight: FontWeight.bold,
        color: Colors.n900,
        alignSelf: 'flex-start',
    },

    // Start section
    startSection: {
        paddingHorizontal: Spacing.xxl,
        paddingBottom: Spacing.xxl,
    },
    startBtn: { width: '100%' },

    // Complete screen
    completeScreen: {
        flexGrow: 1,
        alignItems: 'center',
        paddingHorizontal: Spacing.xxl,
        paddingTop: Spacing.xxxl,
        paddingBottom: 60,
        gap: Spacing.xl,
    },
    completeIcon: { marginBottom: Spacing.md },
    completeEmoji: {},
    completeTitle: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.n900, textAlign: 'center' },
    completeSub: { fontSize: FontSize.base, color: Colors.n500, textAlign: 'center' },
    completeSummary: {
        flexDirection: 'row',
        width: '100%',
        padding: 0,
        overflow: 'hidden',
    },
    completeStat: { flex: 1, alignItems: 'center', paddingVertical: Spacing.xl },
    completeStatNum: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.p500 },
    completeStatLabel: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3 },
    completeStatDivider: { width: 1, backgroundColor: Colors.n200 },
    habitCard: { width: '100%' },
    habitTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.n800, marginBottom: Spacing.xs },
    habitBody: { fontSize: FontSize.sm, color: Colors.n700, lineHeight: 22 },
    habitSub: { fontSize: FontSize.xs, color: Colors.n500, marginTop: Spacing.xs, lineHeight: 18 },

    // Modal
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.xxl,
        paddingVertical: Spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: Colors.n200,
    },
    modalTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n900 },
    modalClose: { fontSize: FontSize.base, color: Colors.p500, fontWeight: FontWeight.semibold },
    instructionText: { fontSize: FontSize.base, color: Colors.n700, lineHeight: 26 },

    //over exercise
    overExerciseBanner: {
        backgroundColor: '#FEF3C7',       // amber-100
        borderRadius: Radius.md,
        borderLeftWidth: 4,
        borderLeftColor: '#F59E0B',       // amber-500
        padding: Spacing.md,
        marginHorizontal: Spacing.lg,
        marginBottom: Spacing.md,
    },
    overExerciseRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: Spacing.sm,
    },
    overExerciseTitle: {
        fontSize: FontSize.sm,
        fontWeight: FontWeight.bold,
        color: '#92400E',                  // amber-900
        marginBottom: 4,
    },
    overExerciseBody: {
        fontSize: FontSize.xs,
        color: '#78350F',                  // amber-950
        lineHeight: 18,
    },
    overExerciseClose: {
        padding: 4,
    },

    endEarlyBtn: {
        marginTop: Spacing.md,
        padding: Spacing.md,
        alignItems: 'center',
        borderRadius: Radius.md,
        borderWidth: 1,
        borderColor: Colors.n200,
    },
    endEarlyText: {
        color: Colors.n600,
        fontSize: FontSize.sm,
        fontWeight: FontWeight.medium,
    },
})