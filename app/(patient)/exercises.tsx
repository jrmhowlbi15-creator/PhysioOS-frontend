import React from 'react'
import {
    View, Text, StyleSheet, FlatList,
    TouchableOpacity, RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Dumbbell, Lightbulb, Clock, Check } from 'lucide-react-native'
import { useQuery } from '@tanstack/react-query'
import { Card } from '../../src/components/ui/Card'
import { Badge } from '../../src/components/ui/Badge'
import {
    Colors, FontSize, FontWeight,
    Spacing, Radius, Shadow,
} from '../../src/theme'
import { api } from '../../src/api/client'

export default function ExercisesScreen() {
    const { data: program, isLoading, refetch } = useQuery({
        queryKey: ['active-program'],
        queryFn: async () => {
            try {
                return (await api.get('/patient/home-programs/active')).data
            } catch { return null }
        },
    })

    const exercises = program?.exercises ?? []

    const today = new Date().toISOString().split('T')[0]
    const isCompletedToday = (ex: any) =>
        ex.compliance?.some((c: any) => c.loggedDate?.startsWith(today) && c.completed)

    return (
        <SafeAreaView style={styles.safe}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>My Exercises</Text>
                <Text style={styles.sub}>
                    {program ? program.title : 'No program assigned yet'}
                </Text>
            </View>

            {exercises.length === 0 ? (
                <View style={styles.empty}>
                    <View style={styles.emptyIcon}>
                        <Dumbbell size={56} color={Colors.n400} strokeWidth={1.5} />
                    </View>
                    <Text style={styles.emptyTitle}>No exercises yet</Text>
                    <Text style={styles.emptyBody}>
                        Your physiotherapist will assign a home exercise program
                        after your first assessment appointment.
                    </Text>
                </View>
            ) : (
                <FlatList
                    data={exercises}
                    keyExtractor={ex => ex.id}
                    contentContainerStyle={styles.list}
                    refreshControl={
                        <RefreshControl
                            refreshing={isLoading}
                            onRefresh={refetch}
                            tintColor={Colors.p500}
                        />
                    }
                    ListHeaderComponent={
                        <View style={styles.progressHeader}>
                            <Text style={styles.progressLabel}>Today's progress</Text>
                            <Text style={styles.progressCount}>
                                {exercises.filter(isCompletedToday).length} / {exercises.length} done
                            </Text>
                            <View style={styles.progressBar}>
                                <View style={[
                                    styles.progressFill,
                                    {
                                        width: `${exercises.length > 0
                                            ? (exercises.filter(isCompletedToday).length / exercises.length) * 100
                                            : 0}%`,
                                    },
                                ]} />
                            </View>
                        </View>
                    }
                    renderItem={({ item: ex, index }) => {
                        const done = isCompletedToday(ex)
                        const lib = ex.exerciseLibrary
                        return (
                            <TouchableOpacity
                                onPress={() => router.push(`/(patient)/exercises/${ex.id}` as any)}
                                activeOpacity={0.85}
                            >
                                <Card style={[styles.exCard, done && styles.exCardDone]}>
                                    {/* Number */}
                                    <View style={styles.exRow}>
                                        <View style={[styles.exNum, done && styles.exNumDone]}>
                                            {done ? (
                                                <Check size={16} color={Colors.white} strokeWidth={3} />
                                            ) : (
                                                <Text style={[styles.exNumText, done && styles.exNumTextDone]}>
                                                    {index + 1}
                                                </Text>
                                            )}
                                        </View>

                                        <View style={styles.exInfo}>
                                            <Text style={[styles.exName, done && styles.exNameDone]}>
                                                {ex.customName ?? lib?.name}
                                            </Text>

                                            {/* Prescription chips */}
                                            <View style={styles.exPrescRow}>
                                                {ex.sets && (
                                                    <View style={styles.exPrescChip}>
                                                        <Text style={styles.exPrescText}>{ex.sets} sets</Text>
                                                    </View>
                                                )}
                                                {ex.reps && (
                                                    <View style={styles.exPrescChip}>
                                                        <Text style={styles.exPrescText}>{ex.reps} reps</Text>
                                                    </View>
                                                )}
                                                {ex.holdSeconds && (
                                                    <View style={styles.exPrescChip}>
                                                        <Text style={styles.exPrescText}>{ex.holdSeconds}s hold</Text>
                                                    </View>
                                                )}
                                            </View>

                                            {/* Habit anchor */}
                                            {ex.habitInstruction && (
                                                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: Spacing.xs }}>
                                                    <Clock size={12} color={Colors.warning} strokeWidth={1.5} />
                                                    <Text style={[styles.exHabit, { marginTop: 0, marginLeft: 4 }]} numberOfLines={1}>
                                                        {ex.habitInstruction}
                                                    </Text>
                                                </View>
                                            )}
                                        </View>

                                        <View style={styles.exRight}>
                                            {done
                                                ? <Badge label="Done" variant="success" />
                                                : <Badge label="To do" variant="neutral" />
                                            }
                                            <Text style={styles.exArrow}>→</Text>
                                        </View>
                                    </View>

                                    {/* Why it helps */}
                                    {lib?.whyItHelpsText && (
                                        <View style={styles.whyBox}>
                                            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 4 }}>
                                                <Lightbulb size={16} color={Colors.n500} strokeWidth={1.5} />
                                                <Text style={styles.whyText} numberOfLines={2}>
                                                    {lib.whyItHelpsText}
                                                </Text>
                                            </View>
                                        </View>
                                    )}
                                </Card>
                            </TouchableOpacity>
                        )
                    }}
                />
            )}
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.background },

    header: {
        backgroundColor: Colors.n900,
        paddingHorizontal: Spacing.xxl,
        paddingTop: Spacing.xl,
        paddingBottom: Spacing.xxl,
    },
    title: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.white },
    sub: { fontSize: FontSize.sm, color: Colors.n400, marginTop: 4 },

    empty: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: Spacing.xxxl,
        gap: Spacing.lg,
    },
    emptyIcon: {},
    emptyTitle: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.n700, textAlign: 'center' },
    emptyBody: { fontSize: FontSize.base, color: Colors.n400, textAlign: 'center', lineHeight: 24 },

    list: { padding: Spacing.lg, gap: Spacing.md },

    progressHeader: {
        backgroundColor: Colors.white,
        borderRadius: Radius.lg,
        padding: Spacing.xl,
        marginBottom: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.n200,
        ...Shadow.sm,
    },
    progressLabel: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.n500, textTransform: 'uppercase', letterSpacing: 0.6 },
    progressCount: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.p500, marginTop: 4, marginBottom: Spacing.md },
    progressBar: {
        height: 8,
        backgroundColor: Colors.n100,
        borderRadius: Radius.full,
        overflow: 'hidden',
    },
    progressFill: { height: '100%', backgroundColor: Colors.p500, borderRadius: Radius.full },

    exCard: { padding: Spacing.lg },
    exCardDone: { opacity: 0.75 },

    exRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
    exNum: {
        width: 36, height: 36,
        borderRadius: 18,
        backgroundColor: Colors.p50,
        borderWidth: 2,
        borderColor: Colors.p200,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    exNumDone: { backgroundColor: Colors.p500, borderColor: Colors.p500 },
    exNumText: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.p700 },
    exNumTextDone: { color: Colors.white },

    exInfo: { flex: 1 },
    exName: { fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.n900 },
    exNameDone: { textDecorationLine: 'line-through', color: Colors.n400 },
    exPrescRow: { flexDirection: 'row', gap: Spacing.xs, marginTop: Spacing.xs, flexWrap: 'wrap' },
    exPrescChip: {
        backgroundColor: Colors.p50,
        borderRadius: Radius.full,
        paddingHorizontal: Spacing.sm,
        paddingVertical: 2,
        borderWidth: 1,
        borderColor: Colors.p200,
    },
    exPrescText: { fontSize: FontSize.xs, color: Colors.p700, fontWeight: FontWeight.semibold },
    exHabit: { fontSize: FontSize.xs, color: Colors.warning, marginTop: Spacing.xs },
    exRight: { alignItems: 'flex-end', gap: Spacing.xs },
    exArrow: { color: Colors.n400, fontSize: FontSize.lg },

    whyBox: {
        marginTop: Spacing.md,
        paddingTop: Spacing.md,
        borderTopWidth: 1,
        borderTopColor: Colors.n100,
    },
    whyText: { fontSize: FontSize.xs, color: Colors.n500, lineHeight: 18 },
})