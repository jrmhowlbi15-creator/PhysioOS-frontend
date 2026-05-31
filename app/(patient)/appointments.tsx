import React, { useState } from 'react'
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, Alert, RefreshControl,
    Modal, Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../src/components/ui/Button'
import { Card } from '../../src/components/ui/Card'
import { Badge } from '../../src/components/ui/Badge'
import {
    Colors, FontSize, FontWeight,
    Spacing, Radius, Shadow,
} from '../../src/theme'
import { api } from '../../src/api/client'
import {
    Hourglass, CheckCircle, CheckSquare, XCircle, BellOff,
    CircleAlert, Calendar, CalendarPlus, User, Info,
    ClipboardList, Star, X, ChevronLeft, ChevronRight, ArrowRight
} from 'lucide-react-native'

// ─── TYPES ───────────────────────────────────────────────────
interface Appointment {
    id: string
    requestedDatetime: string
    confirmedDatetime: string | null
    status: string
    isFirstAppointment: boolean
    sessionFee: number | null
    billingModeAgreed: string | null
    declineReason: string | null
    physiotherapist: {
        fullName: string
        practiceName: string | null
    }
}

// ─── STATUS CONFIG ───────────────────────────────────────────
const STATUS: Record<string, { label: string; variant: any; icon: any; iconColor: string; desc: string }> = {
    PENDING_CONFIRMATION: {
        label: 'Pending',
        variant: 'warning',
        icon: Hourglass,
        iconColor: Colors.warning,
        desc: 'Waiting for your physiotherapist to confirm a time',
    },
    CONFIRMED: {
        label: 'Confirmed',
        variant: 'success',
        icon: CheckCircle,
        iconColor: Colors.success,
        desc: 'Your appointment is confirmed',
    },
    COMPLETED: {
        label: 'Completed',
        variant: 'neutral',
        icon: CheckSquare,
        iconColor: Colors.n500,
        desc: 'Session completed',
    },
    DECLINED: {
        label: 'Declined',
        variant: 'danger',
        icon: XCircle,
        iconColor: Colors.danger,
        desc: 'Could not be confirmed at that time — please request again',
    },
    CANCELLED_BY_PATIENT: {
        label: 'Cancelled',
        variant: 'neutral',
        icon: BellOff,
        iconColor: Colors.n500,
        desc: 'You cancelled this appointment',
    },
    DNA: {
        label: 'Did not attend',
        variant: 'danger',
        icon: CircleAlert,
        iconColor: Colors.danger,
        desc: 'Marked as did not attend',
    },
}

// ─── DATE PICKER ─────────────────────────────────────────────
const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
]

const TIMES = [
    '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
    '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
    '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
    '17:00', '17:30',
]

function DateTimePicker({
    onSelect, onClose,
}: {
    onSelect: (datetime: Date) => void
    onClose: () => void
}) {
    const today = new Date()
    const [viewYear, setViewYear] = useState(today.getFullYear())
    const [viewMonth, setViewMonth] = useState(today.getMonth())
    const [selDate, setSelDate] = useState<Date | null>(null)
    const [selTime, setSelTime] = useState<string | null>(null)

    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const firstDay = new Date(viewYear, viewMonth, 1).getDay()
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)
    const blanks = Array.from({ length: firstDay })

    const isPast = (day: number) => {
        const d = new Date(viewYear, viewMonth, day)
        d.setHours(0, 0, 0, 0)
        const t = new Date()
        t.setHours(0, 0, 0, 0)
        return d <= t  // blocks today and earlier — patient must book for tomorrow or later
    }

    const isWeekend = (day: number) => {
        const dow = new Date(viewYear, viewMonth, day).getDay()
        return dow === 0 || dow === 6
    }

    const prevMonth = () => {
        if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11) }
        else setViewMonth(m => m - 1)
    }
    const nextMonth = () => {
        if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0) }
        else setViewMonth(m => m + 1)
    }

    const confirm = () => {
        if (!selDate || !selTime) return
        const [h, m] = selTime.split(':').map(Number)
        const dt = new Date(selDate)
        dt.setHours(h, m, 0, 0)
        onSelect(dt)
    }

    return (
        <View style={dp.overlay}>
            <View style={dp.sheet}>

                {/* Header */}
                <View style={dp.header}>
                    <Text style={dp.headerTitle}>Request appointment</Text>
                    <TouchableOpacity onPress={onClose}>
                        <X size={22} color={Colors.n400} />
                    </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false}>
                    {/* Month navigation */}
                    <View style={dp.monthNav}>
                        <TouchableOpacity style={dp.monthArrow} onPress={prevMonth}>
                            <ChevronLeft size={24} color={Colors.n700} />
                        </TouchableOpacity>
                        <Text style={dp.monthLabel}>
                            {MONTHS[viewMonth]} {viewYear}
                        </Text>
                        <TouchableOpacity style={dp.monthArrow} onPress={nextMonth}>
                            <ChevronRight size={24} color={Colors.n700} />
                        </TouchableOpacity>
                    </View>

                    {/* Day headers */}
                    <View style={dp.dayHeaders}>
                        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                            <Text key={d} style={dp.dayHeader}>{d}</Text>
                        ))}
                    </View>

                    {/* Calendar grid */}
                    <View style={dp.grid}>
                        {blanks.map((_, i) => <View key={`b${i}`} style={dp.cell} />)}
                        {days.map(day => {
                            const past = isPast(day)
                            const weekend = isWeekend(day)
                            const disabled = past || weekend
                            const d = new Date(viewYear, viewMonth, day)
                            const selected = selDate?.toDateString() === d.toDateString()
                            return (
                                <TouchableOpacity
                                    key={day}
                                    style={[
                                        dp.cell,
                                        selected && dp.cellSelected,
                                        disabled && dp.cellDisabled,
                                    ]}
                                    onPress={() => !disabled && setSelDate(d)}
                                    disabled={disabled}
                                    activeOpacity={0.7}
                                >
                                    <Text style={[
                                        dp.cellText,
                                        selected && dp.cellTextSelected,
                                        disabled && dp.cellTextDisabled,
                                    ]}>
                                        {day}
                                    </Text>
                                </TouchableOpacity>
                            )
                        })}
                    </View>

                    {/* Hint */}
                    <Text style={dp.calHint}>
                        Weekends and past dates are not available
                    </Text>

                    {/* Time slots */}
                    {selDate && (
                        <View style={dp.timeSection}>
                            <Text style={dp.timeSectionTitle}>
                                Select a preferred time for{' '}
                                {selDate.toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })}
                            </Text>
                            <Text style={dp.timeSectionHint}>
                                Your physiotherapist will confirm the final time
                            </Text>
                            <View style={dp.timeGrid}>
                                {TIMES.map(t => (
                                    <TouchableOpacity
                                        key={t}
                                        style={[dp.timeSlot, selTime === t && dp.timeSlotSelected]}
                                        onPress={() => setSelTime(t)}
                                        activeOpacity={0.8}
                                    >
                                        <Text style={[dp.timeSlotText, selTime === t && dp.timeSlotTextSelected]}>
                                            {t}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    )}

                    {/* Notes */}
                    {selDate && selTime && (
                        <View style={dp.confirmSection}>
                            <View style={dp.confirmBox}>
                                <Text style={dp.confirmTitle}>Your request</Text>
                                <Text style={dp.confirmDate}>
                                    {selDate.toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                                </Text>
                                <Text style={dp.confirmTime}>Preferred time: {selTime}</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginTop: Spacing.xs }}>
                                    <ClipboardList size={14} color={Colors.n500} />
                                    <Text style={[dp.confirmNote, { marginTop: 0 }]}>
                                        Your physiotherapist will confirm or suggest a different time
                                    </Text>
                                </View>
                            </View>
                        </View>
                    )}
                </ScrollView>

                {/* Confirm button */}
                <View style={dp.footer}>
                    <Button
                        label="Send appointment request"
                        onPress={confirm}
                        disabled={!selDate || !selTime}
                        size="lg"
                        style={{ width: '100%' }}
                    />
                </View>

            </View>
        </View>
    )
}

const dp = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: Radius.xl,
        borderTopRightRadius: Radius.xl,
        maxHeight: '92%',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.xxl,
        paddingVertical: Spacing.xl,
        borderBottomWidth: 1,
        borderBottomColor: Colors.n200,
    },
    headerTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n900 },
    closeBtn: { fontSize: 22, color: Colors.n400 },

    monthNav: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.lg,
    },
    monthArrow: {
        width: 40, height: 40,
        borderRadius: 20,
        backgroundColor: Colors.n100,
        alignItems: 'center',
        justifyContent: 'center',
    },
    monthArrowText: { fontSize: 24, color: Colors.n700, fontWeight: FontWeight.bold },
    monthLabel: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n900 },

    dayHeaders: {
        flexDirection: 'row',
        paddingHorizontal: Spacing.xl,
        marginBottom: Spacing.xs,
    },
    dayHeader: {
        width: '14.28%',
        textAlign: 'center',
        fontSize: FontSize.xs,
        fontWeight: FontWeight.bold,
        color: Colors.n400,
        textTransform: 'uppercase',
    },

    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: Spacing.xl,
        // Removed gap: 2 to prevent Saturday (7th element) from wrapping
    },
    cell: {
        width: '14.28%', // Safe percentage that guarantees 7 items fit without wrapping
        aspectRatio: 1,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: Radius.full,
        marginBottom: 2, // Adds vertical spacing instead of gap
    },
    cellSelected: { backgroundColor: Colors.p500 },
    cellDisabled: { opacity: 0.3 },
    cellText: { fontSize: FontSize.base, color: Colors.n900, fontWeight: FontWeight.medium },
    cellTextSelected: { color: Colors.white, fontWeight: FontWeight.bold },
    cellTextDisabled: { color: Colors.n400 },
    calHint: {
        fontSize: FontSize.xs,
        color: Colors.n400,
        textAlign: 'center',
        marginTop: Spacing.md,
        marginBottom: Spacing.xl,
    },

    timeSection: { paddingHorizontal: Spacing.xl, marginBottom: Spacing.xl },
    timeSectionTitle: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.n900, marginBottom: Spacing.xs },
    timeSectionHint: { fontSize: FontSize.xs, color: Colors.n400, marginBottom: Spacing.md },
    timeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    timeSlot: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderRadius: Radius.md,
        borderWidth: 1.5,
        borderColor: Colors.n200,
        backgroundColor: Colors.n50,
    },
    timeSlotSelected: { backgroundColor: Colors.p500, borderColor: Colors.p500 },
    timeSlotText: { fontSize: FontSize.sm, color: Colors.n700, fontWeight: FontWeight.medium },
    timeSlotTextSelected: { color: Colors.white, fontWeight: FontWeight.bold },

    confirmSection: { paddingHorizontal: Spacing.xl, marginBottom: Spacing.md },
    confirmBox: {
        backgroundColor: Colors.p50,
        borderRadius: Radius.lg,
        borderWidth: 1,
        borderColor: Colors.p200,
        padding: Spacing.xl,
        gap: Spacing.xs,
    },
    confirmTitle: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.p700, textTransform: 'uppercase', letterSpacing: 0.5 },
    confirmDate: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n900 },
    confirmTime: { fontSize: FontSize.base, color: Colors.p600, fontWeight: FontWeight.semibold },
    confirmNote: { fontSize: FontSize.xs, color: Colors.n500, marginTop: Spacing.xs, lineHeight: 18 },

    footer: {
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.xl,
        borderTopWidth: 1,
        borderTopColor: Colors.n200,
        backgroundColor: Colors.white,
    },
})

// ─── APPOINTMENT CARD ────────────────────────────────────────
function AppointmentCard({ appt }: { appt: Appointment }) {
    const cfg = STATUS[appt.status] ?? STATUS.PENDING_CONFIRMATION
    const datetime = new Date(appt.confirmedDatetime ?? appt.requestedDatetime)
    const isPast = datetime < new Date()

    return (
        <Card style={[styles.apptCard, isPast && appt.status === 'COMPLETED' && styles.apptCardPast]}>
            {/* Top row */}
            <View style={styles.apptTop}>
                <View style={styles.apptIconWrap}>
                    <cfg.icon size={24} color={cfg.iconColor} />
                </View>
                <View style={styles.apptTopInfo}>
                    <Text style={styles.apptDate}>
                        {datetime.toLocaleDateString('en-NG', {
                            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
                        })}
                    </Text>
                    <Text style={styles.apptTime}>
                        {appt.confirmedDatetime
                            ? datetime.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })
                            : 'Time to be confirmed'
                        }
                    </Text>
                </View>
                <Badge label={cfg.label} variant={cfg.variant} />
            </View>

            {/* Physio */}
            <View style={styles.apptPhysio}>
                <User size={16} color={Colors.n600} />
                <Text style={styles.apptPhysioName}>
                    {appt.physiotherapist?.fullName ?? 'Your physiotherapist'}
                    {appt.physiotherapist?.practiceName
                        ? ` · ${appt.physiotherapist.practiceName}`
                        : ''
                    }
                </Text>
            </View>

            {/* Status description */}
            <Text style={styles.apptStatusDesc}>{cfg.desc}</Text>

            {/* First appointment badge */}
            {appt.isFirstAppointment && (
                <View style={styles.firstBadge}>
                    <Star size={12} color={Colors.info} fill={Colors.info} />
                    <Text style={[styles.firstBadgeText, { marginLeft: 4 }]}>First appointment</Text>
                </View>
            )}

            {/* Fee */}
            {appt.sessionFee && (
                <View style={styles.feeRow}>
                    <Text style={styles.feeLabel}>Session fee</Text>
                    <Text style={styles.feeValue}>
                        ₦{Number(appt.sessionFee).toLocaleString()}
                        {appt.billingModeAgreed ? ` · ${appt.billingModeAgreed.replace('_', ' ')}` : ''}
                    </Text>
                </View>
            )}

            {/* Decline reason */}
            {appt.declineReason && (
                <View style={styles.declineBox}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.xs }}>
                        <Info size={16} color={Colors.danger} />
                        <Text style={[styles.declineText, { flex: 1 }]}>
                            {appt.declineReason}
                        </Text>
                    </View>
                </View>
            )}

            {/* Pre-assessment reminder */}
            {appt.status === 'CONFIRMED' && appt.isFirstAppointment && (
                <View style={styles.assessmentReminder}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
                        <ClipboardList size={16} color={Colors.p800} />
                        <Text style={styles.assessmentReminderTitle}>Pre-assessment form</Text>
                    </View>
                    <Text style={styles.assessmentReminderBody}>
                        Your physiotherapist needs you to complete your pre-assessment
                        before this appointment. This helps them prepare for your first session.
                    </Text>
                </View>
            )}
        </Card>
    )
}

// ─── MAIN SCREEN ─────────────────────────────────────────────
export default function PatientAppointments() {
    const [showPicker, setShowPicker] = useState(false)
    const queryClient = useQueryClient()

    const { data, isLoading, refetch } = useQuery({
        queryKey: ['patient-appointments'],
        queryFn: async () => (await api.get('/patient/appointments')).data,
    })

    const appointments: Appointment[] = Array.isArray(data) ? data : []

    const upcoming = appointments.filter(a =>
        ['PENDING_CONFIRMATION', 'CONFIRMED'].includes(a.status)
    )
    const past = appointments.filter(a =>
        ['COMPLETED', 'DECLINED', 'DNA', 'CANCELLED_BY_PATIENT'].includes(a.status)
    )

    const bookMutation = useMutation({
        mutationFn: async (datetime: Date) =>
            api.post('/appointments', { requestedDatetime: datetime.toISOString() }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patient-appointments'] })
            setShowPicker(false)
            Alert.alert(
                'Request sent',
                'Your appointment request has been sent to your physiotherapist. ' +
                'You will receive a notification when they confirm your time.',
                [{ text: 'OK' }]
            )
        },
        onError: (err: any) => {
            setShowPicker(false)
            Alert.alert(
                'Could not send request',
                err?.response?.data?.message ?? 'Please check your connection and try again'
            )
        },
    })

    return (
        <SafeAreaView style={styles.safe}>

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: Spacing.md }}>
                    <Text style={{ color: Colors.p500, fontSize: FontSize.base, fontWeight: '600' }}>← Back</Text>
                </TouchableOpacity>
                <View>
                    <Text style={styles.title}>Appointments</Text>
                    <Text style={styles.sub}>Book and manage your physio sessions</Text>
                </View>
            </View>

            <ScrollView
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={isLoading}
                        onRefresh={refetch}
                        tintColor={Colors.p500}
                    />
                }
            >
                {/* Book button */}
                <TouchableOpacity
                    style={styles.bookBtn}
                    onPress={() => setShowPicker(true)}
                    activeOpacity={0.85}
                >
                    <View style={styles.bookBtnLeft}>
                        <CalendarPlus size={32} color={Colors.n900} />
                        <View>
                            <Text style={styles.bookBtnTitle}>Request new appointment</Text>
                            <Text style={styles.bookBtnSub}>
                                Choose a preferred date and time
                            </Text>
                        </View>
                    </View>
                    <ArrowRight size={24} color={Colors.white} />
                </TouchableOpacity>

                {/* Upcoming appointments */}
                {upcoming.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Upcoming</Text>
                        {upcoming.map(appt => (
                            <AppointmentCard key={appt.id} appt={appt} />
                        ))}
                    </View>
                )}

                {/* Past appointments */}
                {past.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Past sessions</Text>
                        {past.map(appt => (
                            <AppointmentCard key={appt.id} appt={appt} />
                        ))}
                    </View>
                )}

                {/* Empty state */}
                {appointments.length === 0 && !isLoading && (
                    <View style={styles.empty}>
                        <Calendar size={52} color={Colors.n400} />
                        <Text style={styles.emptyTitle}>No appointments yet</Text>
                        <Text style={styles.emptyBody}>
                            Request your first appointment above.{'\n'}
                            Your physiotherapist will confirm a time and date.
                        </Text>
                    </View>
                )}

                {/* How it works */}
                <Card style={styles.howCard}>
                    <Text style={styles.howTitle}>How booking works</Text>
                    {[
                        { step: '1', text: 'You request an appointment by choosing a preferred date and time' },
                        { step: '2', text: 'Your physiotherapist reviews your request and confirms a time' },
                        { step: '3', text: 'You receive a notification when your appointment is confirmed' },
                        { step: '4', text: 'If it is your first appointment, complete your pre-assessment form before attending' },
                    ].map(item => (
                        <View key={item.step} style={styles.howItem}>
                            <View style={styles.howBadge}>
                                <Text style={styles.howBadgeText}>{item.step}</Text>
                            </View>
                            <Text style={styles.howText}>{item.text}</Text>
                        </View>
                    ))}
                </Card>

            </ScrollView>

            {/* Date/time picker modal */}
            <Modal
                visible={showPicker}
                animationType="slide"
                transparent
                statusBarTranslucent
            >
                <DateTimePicker
                    onSelect={dt => bookMutation.mutate(dt)}
                    onClose={() => setShowPicker(false)}
                />
            </Modal>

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

    scroll: { padding: Spacing.xl, paddingBottom: 100, gap: Spacing.md },

    // Book button
    bookBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: Colors.p500,
        borderRadius: Radius.xl,
        padding: Spacing.xl,
        ...Shadow.md,
    },
    bookBtnLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    bookBtnIcon: { fontSize: 32 },
    bookBtnTitle: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.white },
    bookBtnSub: { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.75)', marginTop: 3 },
    bookBtnArrow: { fontSize: FontSize.xxl, color: Colors.white },

    // Sections
    section: { gap: Spacing.md },
    sectionTitle: {
        fontSize: FontSize.xs,
        fontWeight: '700',
        color: Colors.n500,
        textTransform: 'uppercase',
        letterSpacing: 0.7,
    },

    // Appointment card
    apptCard: { padding: Spacing.xl, gap: Spacing.md },
    apptCardPast: { opacity: 0.75 },

    apptTop: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
    apptIconWrap: { flexShrink: 0 },
    apptTopInfo: { flex: 1 },
    apptDate: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.n900 },
    apptTime: {
        fontSize: FontSize.sm,
        color: Colors.p500,
        fontWeight: FontWeight.semibold,
        marginTop: 3,
    },

    apptPhysio: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        backgroundColor: Colors.n50,
        borderRadius: Radius.md,
        padding: Spacing.sm,
    },
    apptPhysioName: {
        fontSize: FontSize.sm,
        color: Colors.n700,
        fontWeight: FontWeight.medium,
        flex: 1,
    },

    apptStatusDesc: { fontSize: FontSize.sm, color: Colors.n500, lineHeight: 20 },

    firstBadge: {
        backgroundColor: Colors.infoBg,
        borderRadius: Radius.sm,
        padding: Spacing.xs,
        alignSelf: 'flex-start',
        borderWidth: 1,
        borderColor: Colors.info,
        flexDirection: 'row',
        alignItems: 'center',
    },
    firstBadgeText: { fontSize: FontSize.xs, color: Colors.info, fontWeight: FontWeight.semibold },

    feeRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: Colors.n50,
        borderRadius: Radius.md,
        padding: Spacing.md,
    },
    feeLabel: { fontSize: FontSize.sm, color: Colors.n500 },
    feeValue: { fontSize: FontSize.sm, color: Colors.n800, fontWeight: FontWeight.semibold },

    declineBox: {
        backgroundColor: Colors.dangerBg,
        borderRadius: Radius.md,
        padding: Spacing.md,
        borderWidth: 1,
        borderColor: Colors.danger,
    },
    declineText: { fontSize: FontSize.sm, color: Colors.danger, lineHeight: 20 },

    assessmentReminder: {
        backgroundColor: Colors.p50,
        borderRadius: Radius.md,
        padding: Spacing.lg,
        borderWidth: 1,
        borderColor: Colors.p200,
        gap: Spacing.xs,
    },
    assessmentReminderTitle: {
        fontSize: FontSize.sm,
        fontWeight: FontWeight.bold,
        color: Colors.p800,
    },
    assessmentReminderBody: {
        fontSize: FontSize.xs,
        color: Colors.p700,
        lineHeight: 18,
    },

    // Empty state
    empty: {
        alignItems: 'center',
        paddingTop: Spacing.xxxl,
        paddingBottom: Spacing.xl,
        gap: Spacing.md,
    },
    emptyIcon: { fontSize: 52 },
    emptyTitle: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.n700 },
    emptyBody: {
        fontSize: FontSize.base,
        color: Colors.n400,
        textAlign: 'center',
        lineHeight: 24,
    },

    // How it works
    howCard: { padding: Spacing.xl, gap: Spacing.lg },
    howTitle: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.n900 },
    howItem: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
    howBadge: {
        width: 28, height: 28,
        borderRadius: 14,
        backgroundColor: Colors.p50,
        borderWidth: 1.5,
        borderColor: Colors.p200,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        marginTop: 2,
    },
    howBadgeText: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, color: Colors.p700 },
    howText: { flex: 1, fontSize: FontSize.sm, color: Colors.n600, lineHeight: 20 },
})