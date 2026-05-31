import React, { useState, useEffect } from 'react'
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, RefreshControl, Alert, TextInput, Modal, Platform
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Card } from '../../src/components/ui/Card'
import { Badge } from '../../src/components/ui/Badge'
import { Button } from '../../src/components/ui/Button'
import {
    Colors, FontSize, FontWeight,
    Spacing, Radius,
} from '../../src/theme'
import { api } from '../../src/api/client'
import { Clock, CheckCircle, CalendarSearch, Menu } from 'lucide-react-native'
import { useNavigation } from 'expo-router'
import { useBottomSheet, ErrorSheet, ConfirmSheet as SystemConfirmSheet } from '../../src/components/feedback'

// ─── TYPES ───────────────────────────────────────────────────
interface Appointment {
    id: string
    patientId: string
    requestedDatetime: string
    confirmedDatetime: string | null
    status: string
    isFirstAppointment: boolean
    billingModeAgreed: string | null
    sessionFee: number | null
    declineReason: string | null
    patient: {
        fullName: string
        occupation: string | null
    }
}

// ─── WEEK STRIP ──────────────────────────────────────────────
function WeekStrip({
    selected, onSelect,
}: { selected: Date; onSelect: (d: Date) => void }) {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const today = new Date()

    const week = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(selected)
        d.setDate(selected.getDate() - 3 + i)
        return d
    })

    return (
        <View style={ws.wrap}>
            <View style={ws.row}>
                {week.map((d, i) => {
                    const isToday = d.toDateString() === today.toDateString()
                    const isSelected = d.toDateString() === selected.toDateString()
                    return (
                        <TouchableOpacity
                            key={i}
                            style={[
                                ws.day,
                                isToday && ws.today,
                                isSelected && ws.selected,
                            ]}
                            onPress={() => onSelect(new Date(d))}
                            activeOpacity={0.8}
                        >
                            <Text style={[ws.dayName, isSelected && ws.selectedText]}>
                                {days[d.getDay()]}
                            </Text>
                            <Text style={[ws.dayNum, isSelected && ws.selectedText, isToday && !isSelected && ws.todayText]}>
                                {d.getDate()}
                            </Text>
                        </TouchableOpacity>
                    )
                })}
            </View>
        </View>
    )
}

const ws = StyleSheet.create({
    wrap: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing.md },
    row: { flexDirection: 'row', justifyContent: 'space-between' },
    day: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: Spacing.sm,
        borderRadius: Radius.md,
        marginHorizontal: 2,
    },
    today: { backgroundColor: Colors.n800 },
    selected: { backgroundColor: Colors.p500 },
    dayName: { fontSize: 10, color: Colors.n400, fontWeight: '600', textTransform: 'uppercase' },
    dayNum: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.n300, marginTop: 3 },
    selectedText: { color: Colors.white },
    todayText: { color: Colors.p400 },
})

// ─── STATUS CONFIG ───────────────────────────────────────────
// Maps appointment status to badge config. Badge variants must
// match what the Badge component accepts (likely "neutral",
// "warning", "success", "danger", "info").
const STATUS_CONFIG: Record<string, { badge: string; variant: any; icon: any }> = {
    PENDING_CONFIRMATION: { badge: 'Pending', variant: 'warning', icon: <Clock size={20} color={Colors.warning} strokeWidth={1.5} /> },
    CONFIRMED: { badge: 'Confirmed', variant: 'success', icon: <CheckCircle size={20} color={Colors.p500} strokeWidth={1.5} /> },
    COMPLETED: { badge: 'Completed', variant: 'neutral', icon: <CheckCircle size={20} color={Colors.n500} strokeWidth={1.5} /> },
    DECLINED: { badge: 'Declined', variant: 'danger', icon: null },
    DNA: { badge: 'No-show', variant: 'danger', icon: null },
}

// ─── APPOINTMENT CARD ────────────────────────────────────────
function AppointmentCard({
    appt, onConfirm, onDecline, onComplete, onAddNote
}: {
    appt: Appointment
    onConfirm: (a: Appointment) => void
    onDecline: (id: string) => void
    onComplete: (id: string) => void
    onAddNote: (appt: any) => void
}) {
    const config = STATUS_CONFIG[appt.status] ?? STATUS_CONFIG.PENDING_CONFIRMATION
    const datetime = new Date(appt.confirmedDatetime ?? appt.requestedDatetime)

    return (
        <Card style={ac.card}>
            {/* Time + date strip with status badge on the right */}
            <View style={ac.timeStrip}>
                {config.icon && <View style={ac.timeEmoji}>{config.icon}</View>}
                <View style={ac.timeInfo}>
                    <Text style={ac.time}>
                        {datetime.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                    <Text style={ac.date}>
                        {datetime.toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' })}
                        {appt.status === 'PENDING_CONFIRMATION' && ' (requested)'}
                    </Text>
                </View>
                <Badge label={config.badge} variant={config.variant} />
            </View>

            {/* Patient info row */}
            <View style={ac.patientRow}>
                <View style={ac.avatar}>
                    <Text style={ac.avatarText}>
                        {appt.patient.fullName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </Text>
                </View>
                <View style={ac.patientInfo}>
                    <View style={ac.nameRow}>
                        <Text style={ac.patientName}>{appt.patient.fullName}</Text>
                        {appt.isFirstAppointment && (
                            <View style={ac.firstBadge}>
                                <Text style={ac.firstBadgeText}>First visit</Text>
                            </View>
                        )}
                    </View>
                    {appt.patient.occupation && (
                        <Text style={ac.occupation}>{appt.patient.occupation}</Text>
                    )}
                    {appt.sessionFee && (
                        <Text style={ac.fee}>₦{Number(appt.sessionFee).toLocaleString()} · {appt.billingModeAgreed}</Text>
                    )}
                </View>
                <TouchableOpacity
                    style={ac.viewBtn}
                    onPress={() => router.push(`/(physio)/patient/${appt.patientId}` as any)}
                >
                    <Text style={ac.viewBtnText}>View →</Text>
                </TouchableOpacity>
            </View>

            {/* Action buttons — vary by status */}
            {appt.status === 'PENDING_CONFIRMATION' && (
                <View style={ac.actions}>
                    <Button
                        label="Confirm"
                        onPress={() => onConfirm(appt)}
                        size="sm"
                        style={{ flex: 1 }}
                    />
                    <Button
                        label="Decline"
                        onPress={() => onDecline(appt.id)}
                        variant="danger"
                        size="sm"
                        style={{ flex: 1 }}
                    />
                </View>
            )}

            {appt.status === 'CONFIRMED' && (
                <View style={ac.actions}>
                    <Button
                        label="Add session note"
                        onPress={() => onAddNote(appt)}
                        size="sm"
                        style={{ flex: 2 }}
                    />
                    <Button
                        label="Mark complete"
                        onPress={() => onComplete(appt.id)}
                        variant="secondary"
                        size="sm"
                        style={{ flex: 1 }}
                    />
                </View>
            )}

            {(appt.status === 'COMPLETED' || appt.status === 'DNA') && (
                <View style={ac.statusBadge}>
                    <Text style={ac.statusBadgeText}>
                        {appt.status === 'COMPLETED' ? '✓ Completed' : '✗ No-show'}
                    </Text>
                </View>
            )}
        </Card>
    )
}

const ac = StyleSheet.create({
    card: { padding: Spacing.lg, marginBottom: Spacing.md },
    timeStrip: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.md },
    timeEmoji: {},
    timeInfo: { flex: 1 },
    time: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n900 },
    date: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 2 },

    patientRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    avatar: {
        width: 40, height: 40,
        borderRadius: 20,
        backgroundColor: Colors.p50,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    avatarText: { color: Colors.p800, fontWeight: FontWeight.bold, fontSize: FontSize.sm },
    patientInfo: { flex: 1 },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' },
    patientName: { fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.n900 },
    firstBadge: {
        backgroundColor: Colors.infoBg,
        paddingHorizontal: Spacing.sm,
        paddingVertical: 2,
        borderRadius: Radius.full,
    },
    firstBadgeText: { fontSize: 10, color: Colors.info, fontWeight: FontWeight.bold },
    occupation: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 2 },
    fee: { fontSize: FontSize.xs, color: Colors.p700, marginTop: 2, fontWeight: FontWeight.medium },
    viewBtn: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
    },
    viewBtnText: { color: Colors.p500, fontSize: FontSize.sm, fontWeight: FontWeight.semibold },
    actions: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.lg },
    statusBadge: {
        marginTop: Spacing.md,
        paddingVertical: Spacing.sm,
        alignItems: 'center',
        borderRadius: Radius.sm,
        backgroundColor: Colors.n50,
    },
    statusBadgeText: {
        fontSize: FontSize.xs,
        color: Colors.n500,
        fontWeight: FontWeight.semibold,
    },
})

// ─── CONFIRM MODAL ───────────────────────────────────────────
function ConfirmSheet({
    appt, onClose, onDone,
}: { appt: Appointment; onClose: () => void; onDone: () => void }) {
    const [fee, setFee] = useState('')
    const [billing, setBilling] = useState('PER_SESSION')
    const [confirmedDate, setConfirmedDate] = useState(
        new Date(appt.requestedDatetime).toISOString().split('T')[0]
    )
    const [confirmedTime, setConfirmedTime] = useState(
        new Date(appt.requestedDatetime).toTimeString().slice(0, 5)
    )
    const [loading, setLoading] = useState(false)
    const queryClient = useQueryClient()
    const { showSheet } = useBottomSheet()

    const confirm = async () => {
        if (!fee || parseFloat(fee) <= 0) {
            showSheet(<ErrorSheet title="Enter session fee" message="Please enter a valid session fee" />)
            return
        }

        // Combine date + time into ISO datetime
        const datetime = new Date(`${confirmedDate}T${confirmedTime}:00`)
        if (isNaN(datetime.getTime())) {
            showSheet(<ErrorSheet title="Invalid date/time" message="Please check the date and time" />)
            return
        }

        setLoading(true)
        try {
            await api.post(`/appointments/${appt.id}/confirm`, {
                confirmedDatetime: datetime.toISOString(),
                billingModeAgreed: billing,
                sessionFee: parseFloat(fee),
                currency: 'NGN',
            })
            queryClient.invalidateQueries({ queryKey: ['physio-appointments'] })
            onDone()
        } catch (err: any) {
            showSheet(<ErrorSheet title="Error" message={err?.response?.data?.message ?? 'Could not confirm'} />)
        } finally {
            setLoading(false)
        }
    }

    return (
        <View style={cs.overlay}>
            <View style={cs.sheet}>
                <Text style={cs.title}>Confirm appointment</Text>
                <Text style={cs.subtitle}>
                    {appt.patient.fullName} requested{' '}
                    {new Date(appt.requestedDatetime).toLocaleDateString('en-NG', {
                        weekday: 'short', day: 'numeric', month: 'short'
                    })}
                </Text>

                {/* Confirmed date */}
                <Text style={cs.label}>Confirm date</Text>
                <TextInput
                    style={cs.textInput}
                    value={confirmedDate}
                    onChangeText={setConfirmedDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={Colors.n400}
                />

                {/* Confirmed time */}
                <Text style={cs.label}>Confirm time</Text>
                <TextInput
                    style={cs.textInput}
                    value={confirmedTime}
                    onChangeText={setConfirmedTime}
                    placeholder="HH:MM"
                    placeholderTextColor={Colors.n400}
                />

                {/* Session fee */}
                <Text style={cs.label}>Session fee (₦)</Text>
                <View style={cs.feeInputRow}>
                    <Text style={cs.naira}>₦</Text>
                    <TextInput
                        style={cs.feeInput}
                        value={fee}
                        onChangeText={setFee}
                        placeholder="Enter amount"
                        placeholderTextColor={Colors.n400}
                        keyboardType="numeric"
                    />
                </View>

                {/* Billing mode */}
                <Text style={cs.label}>Billing mode</Text>
                <View style={cs.billingRow}>
                    {['PER_SESSION', 'WEEKLY', 'MONTHLY'].map(b => (
                        <TouchableOpacity
                            key={b}
                            style={[cs.billingBtn, billing === b && cs.billingBtnOn]}
                            onPress={() => setBilling(b)}
                        >
                            <Text style={[cs.billingText, billing === b && cs.billingTextOn]}>
                                {b.replace('_', ' ')}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <View style={cs.actions}>
                    <Button label="Cancel" onPress={onClose} variant="ghost" style={{ flex: 1 }} />
                    <Button label="Confirm" onPress={confirm} loading={loading} style={{ flex: 2 }} />
                </View>
            </View>
        </View>
    )
}

const cs = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: Radius.xl,
        borderTopRightRadius: Radius.xl,
        padding: Spacing.xxl,
        paddingBottom: 40,
        gap: Spacing.md,
    },
    title: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n900 },
    subtitle: { fontSize: FontSize.xs, color: Colors.n500, marginTop: -8 },
    label: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.n600, textTransform: 'uppercase', letterSpacing: 0.6 },

    textInput: {
        borderWidth: 1.5,
        borderColor: Colors.n300,
        borderRadius: Radius.md,
        padding: Spacing.md,
        fontSize: FontSize.base,
        color: Colors.n900,
    },

    feeInputRow: {
        flexDirection: 'row',
        borderWidth: 1.5,
        borderColor: Colors.n300,
        borderRadius: Radius.md,
        padding: Spacing.md,
        alignItems: 'center',
        gap: Spacing.sm,
    },
    naira: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n600 },
    feeInput: { flex: 1, fontSize: FontSize.base, color: Colors.n900, padding: 0 },

    billingRow: { flexDirection: 'row', gap: Spacing.sm },
    billingBtn: {
        flex: 1, paddingVertical: Spacing.sm,
        borderRadius: Radius.md,
        borderWidth: 1.5, borderColor: Colors.n200,
        alignItems: 'center',
    },
    billingBtnOn: { backgroundColor: Colors.p500, borderColor: Colors.p500 },
    billingText: { fontSize: FontSize.xs, color: Colors.n600, fontWeight: FontWeight.semibold },
    billingTextOn: { color: Colors.white },
    actions: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.md },
})

// ─── MAIN SCREEN ─────────────────────────────────────────────
export default function CalendarScreen() {
    const navigation = useNavigation()
    const [selectedDate, setSelectedDate] = useState(new Date())
    const [confirmingAppt, setConfirmingAppt] = useState<Appointment | null>(null)
    const [filterStatus, setFilterStatus] = useState<string | null>(null)
    const queryClient = useQueryClient()

    const { data: allAppts, isLoading, refetch } = useQuery({
        queryKey: ['physio-appointments'],
        queryFn: async () => (await api.get('/physio/appointments')).data,
    })

    const appointments: Appointment[] = allAppts ?? []
    const pendingCount = appointments.filter(a => a.status === 'PENDING_CONFIRMATION').length

    const dayAppts = appointments.filter(a => {
        // Special case: when "Pending" filter is selected, show ALL pending
        // appointments regardless of date. Pending appointments aren't tied
        // to a day — they're requests waiting for the physio to decide.
        if (filterStatus === 'PENDING_CONFIRMATION') {
            return a.status === 'PENDING_CONFIRMATION'
        }

        // Normal case: filter by the selected day
        const d = new Date(a.confirmedDatetime ?? a.requestedDatetime)
        const matches = d.toDateString() === selectedDate.toDateString()
        if (filterStatus) return matches && a.status === filterStatus
        return matches
    })

    const declineMutation = useMutation({
        mutationFn: async (id: string) =>
            api.post(`/appointments/${id}/decline`, { declineReason: 'Unavailable at that time' }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['physio-appointments'] })
        },
    })

    const completeMutation = useMutation({
        mutationFn: async (id: string) =>
            api.post(`/appointments/${id}/complete`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['physio-appointments'] })
            // No blocking alert — the calendar refetch shows the new status
            // and the invoice tab will show the new entry. Patients also see
            // the appointment as completed on their side.
        },
    })

    // ─── Action handlers — defined once, reused across both AppointmentCard render sites ─
    const handleDecline = (appt: Appointment) => {
        if (Platform.OS === 'web') {
            if (window.confirm(`Decline ${appt.patient.fullName}'s appointment request?`)) {
                declineMutation.mutate(appt.id)
            }
        } else {
            Alert.alert(
                'Decline appointment?',
                `Decline ${appt.patient.fullName}'s appointment request?`,
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Decline', style: 'destructive', onPress: () => declineMutation.mutate(appt.id) },
                ]
            )
        }
    }

    const handleComplete = (id: string) => {
        if (Platform.OS === 'web') {
            if (window.confirm('Mark as completed? This will lock the session and auto-generate an invoice.')) {
                completeMutation.mutate(id)
            }
        } else {
            Alert.alert(
                'Mark as completed?',
                'This will lock the session and auto-generate an invoice.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Complete', onPress: () => completeMutation.mutate(id) },
                ]
            )
        }
    }

    const handleAddNote = (appt: Appointment) => {
        router.push(`/(physio)/notes/new?patientId=${appt.patientId}&appointmentId=${appt.id}` as any)
    }

    return (
        <SafeAreaView style={styles.safe}>

            <View style={styles.header}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.lg }}>
                    {Platform.OS !== 'web' && (
                        <TouchableOpacity onPress={() => { }}>
                            <Menu size={24} color={Colors.white} strokeWidth={1.5} />
                        </TouchableOpacity>
                    )}
                    <View>
                        <Text style={styles.title}>Calendar</Text>
                        <Text style={styles.sub}>
                            {selectedDate.toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                        </Text>
                    </View>
                </View>
                {pendingCount > 0 && (
                    <View style={styles.pendingBadge}>
                        <Text style={styles.pendingText}>{pendingCount} pending</Text>
                    </View>
                )}
            </View>

            <View style={styles.weekWrap}>
                <WeekStrip selected={selectedDate} onSelect={setSelectedDate} />
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.filters}
            >
                {[
                    { label: 'All', value: null },
                    { label: 'Pending', value: 'PENDING_CONFIRMATION' },
                    { label: 'Confirmed', value: 'CONFIRMED' },
                    { label: 'Completed', value: 'COMPLETED' },
                    { label: 'Missed', value: 'DNA' },
                ].map(f => (
                    <TouchableOpacity
                        key={f.label}
                        style={[styles.filterChip, filterStatus === f.value && styles.filterChipOn]}
                        onPress={() => setFilterStatus(f.value)}
                    >
                        <Text style={[styles.filterText, filterStatus === f.value && styles.filterTextOn]}>
                            {f.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            <ScrollView
                contentContainerStyle={styles.list}
                refreshControl={
                    <RefreshControl
                        refreshing={isLoading}
                        onRefresh={refetch}
                        tintColor={Colors.p500}
                    />
                }
            >
                {dayAppts.length === 0 ? (
                    <View style={styles.empty}>
                        <View style={styles.emptyIcon}>
                            <CalendarSearch size={48} color={Colors.n400} strokeWidth={1.5} />
                        </View>
                        <Text style={styles.emptyTitle}>
                            {filterStatus === 'PENDING_CONFIRMATION' ? 'No pending requests' : 'No appointments'}
                        </Text>
                        <Text style={styles.emptyBody}>
                            {filterStatus === 'PENDING_CONFIRMATION'
                                ? 'You have no appointments awaiting your decision.'
                                : 'No appointments on this day.\nPatients can request appointments using your invitation link.'
                            }
                        </Text>
                    </View>
                ) : (
                    dayAppts.map(appt => (
                        <AppointmentCard
                            key={appt.id}
                            appt={appt}
                            onConfirm={a => setConfirmingAppt(a)}
                            onDecline={() => handleDecline(appt)}
                            onComplete={handleComplete}
                            onAddNote={handleAddNote}
                        />
                    ))
                )}

                {pendingCount > 0 && (
                    <View style={styles.pendingSection}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.md }}>
                            <Clock size={16} color={Colors.warning} strokeWidth={1.5} />
                            <Text style={[styles.pendingSectionTitle, { marginBottom: 0 }]}>
                                {pendingCount} pending request{pendingCount > 1 ? 's' : ''} (any date)
                            </Text>
                        </View>
                        {appointments
                            .filter(a => a.status === 'PENDING_CONFIRMATION')
                            .map(appt => (
                                <AppointmentCard
                                    key={appt.id}
                                    appt={appt}
                                    onConfirm={a => setConfirmingAppt(a)}
                                    onDecline={() => handleDecline(appt)}
                                    onComplete={handleComplete}
                                    onAddNote={handleAddNote}
                                />
                            ))
                        }
                    </View>
                )}
            </ScrollView>

            {/* Confirm modal — uses Modal for proper layering */}
            <Modal
                visible={!!confirmingAppt}
                animationType="slide"
                transparent
                statusBarTranslucent
                onRequestClose={() => setConfirmingAppt(null)}
            >
                {confirmingAppt && (
                    <ConfirmSheet
                        appt={confirmingAppt}
                        onClose={() => setConfirmingAppt(null)}
                        onDone={() => setConfirmingAppt(null)}
                    />
                )}
            </Modal>

        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.background },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: Colors.n900,
        paddingHorizontal: Spacing.xxl,
        paddingTop: Spacing.xl,
        paddingBottom: Spacing.lg,
    },
    title: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.white },
    sub: { fontSize: FontSize.xs, color: Colors.n400, marginTop: 3 },
    pendingBadge: {
        backgroundColor: Colors.warning,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
        borderRadius: Radius.full,
    },
    pendingText: { fontSize: FontSize.xs, color: Colors.white, fontWeight: FontWeight.bold },

    weekWrap: {
        backgroundColor: Colors.n900,
        paddingTop: Spacing.sm,
        paddingBottom: Spacing.xl,
    },

    filters: {
        backgroundColor: Colors.white,
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.n200,
        maxHeight: 52,
    },
    filterChip: {
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.xs,
        borderRadius: Radius.full,
        borderWidth: 1.5,
        borderColor: Colors.n200,
        marginRight: Spacing.sm,
        backgroundColor: Colors.white,
    },
    filterChipOn: { backgroundColor: Colors.p500, borderColor: Colors.p500 },
    filterText: { fontSize: FontSize.sm, color: Colors.n600, fontWeight: FontWeight.medium },
    filterTextOn: { color: Colors.white },

    list: { padding: Spacing.xl, paddingBottom: 80 },

    empty: {
        alignItems: 'center',
        paddingTop: Spacing.xxxl,
        paddingBottom: Spacing.xxxl,
        gap: Spacing.md,
    },
    emptyIcon: {},
    emptyTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n700 },
    emptyBody: { fontSize: FontSize.sm, color: Colors.n400, textAlign: 'center', lineHeight: 22 },

    pendingSection: { marginTop: Spacing.xxl },
    pendingSectionTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.warning, marginBottom: Spacing.md },
})