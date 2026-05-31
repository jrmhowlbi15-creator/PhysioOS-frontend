import React from 'react'
import {
    View, Text, StyleSheet, FlatList,
    TouchableOpacity, RefreshControl, Platform
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useFocusEffect, useNavigation, router } from 'expo-router'
import { AlertTriangle, Info, MessageSquare, CheckCircle, User, Menu, Check } from 'lucide-react-native'
import { Card } from '../../src/components/ui/Card'
import {
    Colors, FontSize, FontWeight, Spacing, Radius,
} from '../../src/theme'
import { api } from '../../src/api/client'
import { showConfirm } from '../../src/lib/alerts'

const SEVERITY_CONFIG = {
    CRITICAL: { color: Colors.danger, bg: Colors.dangerBg, icon: <AlertTriangle size={16} color={Colors.danger} strokeWidth={1.5} />, label: 'Critical' },
    HIGH: { color: '#b45309', bg: Colors.warningBg, icon: <AlertTriangle size={16} color="#b45309" strokeWidth={1.5} />, label: 'High' },
    MEDIUM: { color: Colors.info, bg: Colors.infoBg, icon: <Info size={16} color={Colors.info} strokeWidth={1.5} />, label: 'Medium' },
    LOW: { color: Colors.n500, bg: Colors.n50, icon: <MessageSquare size={16} color={Colors.n500} strokeWidth={1.5} />, label: 'Low' },
}

export default function AlertsScreen() {
    const queryClient = useQueryClient()
    const navigation = useNavigation()

    const { data, isLoading, refetch } = useQuery({
        queryKey: ['physio-alerts'],
        queryFn: async () => (await api.get('/physio/alerts', {
            params: { status: 'ACTIVE', limit: 50 },
        })).data,
    })

    // Auto-refresh alerts when the tray comes into focus
    useFocusEffect(
        React.useCallback(() => {
            refetch()
        }, [refetch])
    )

    const alerts = Array.isArray(data) ? data : []
    const critical = alerts.filter((a: any) => a.severity === 'CRITICAL')
    const others = alerts.filter((a: any) => a.severity !== 'CRITICAL')

    const resolveMutation = useMutation({
        mutationFn: async (alertId: string) =>
            api.post(`/physio/alerts/${alertId}/resolve`),
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: ['physio-alerts'] }),
    })

    const dismissMutation = useMutation({
        mutationFn: async (alertId: string) =>
            api.post(`/physio/alerts/${alertId}/dismiss`),
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: ['physio-alerts'] }),
    })

    const handleClearTray = () => {
        showConfirm('Clear tray', 'Are you sure you want to dismiss all alerts?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Clear all',
                style: 'destructive',
                onPress: () => {
                    const allAlerts = [...critical, ...others]
                    allAlerts.forEach(a => dismissMutation.mutate(a.id))
                }
            }
        ])
    }

    const renderAlert = ({ item: alert }: { item: any }) => {
        const cfg = SEVERITY_CONFIG[alert.severity as keyof typeof SEVERITY_CONFIG]
            ?? SEVERITY_CONFIG.LOW
        return (
            <Card style={[styles.alertCard, { borderLeftColor: cfg.color, borderLeftWidth: 4 }]}>
                <View style={[styles.alertHeader, { backgroundColor: cfg.bg }]}>
                    <View style={styles.alertIcon}>{cfg.icon}</View>
                    <Text style={[styles.alertSeverity, { color: cfg.color }]}>{cfg.label}</Text>
                    <Text style={styles.alertTime}>
                        {new Date(alert.createdAt).toLocaleDateString('en-NG', {
                            day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                        })}
                    </Text>
                </View>
                <View style={styles.alertBody}>
                    <Text style={styles.alertTitle}>{alert.title}</Text>
                    <Text style={styles.alertBodyText}>{alert.body}</Text>
                    {alert.patient && (
                        <TouchableOpacity
                            style={styles.alertPatientRow}
                            onPress={() => router.push(`/(physio)/patient/${alert.patientId}`)}
                        >
                            <User size={14} color={Colors.p700} strokeWidth={1.5} />
                            <Text style={styles.alertPatientText}>
                                {alert.patient.fullName} — tap to open record →
                            </Text>
                        </TouchableOpacity>
                    )}
                    <View style={styles.alertActions}>
                        <TouchableOpacity
                            style={styles.resolveBtn}
                            onPress={() => resolveMutation.mutate(alert.id)}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                <Check size={14} color={Colors.white} strokeWidth={3} />
                                <Text style={styles.resolveBtnText}>Resolve</Text>
                            </View>
                        </TouchableOpacity>
                        {alert.severity !== 'CRITICAL' && (
                            <TouchableOpacity
                                style={styles.dismissBtn}
                                onPress={() => dismissMutation.mutate(alert.id)}
                            >
                                <Text style={styles.dismissBtnText}>Dismiss</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </Card>
        )
    }

    return (
        <SafeAreaView style={styles.safe}>
            <View style={styles.header}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.lg }}>
                        {Platform.OS !== 'web' && (
                            <TouchableOpacity onPress={() => {
                                // Drawer removed in favor of ClinicalDock
                            }}>
                                <Menu size={24} color={Colors.white} strokeWidth={1.5} />
                            </TouchableOpacity>
                        )}
                        <View>
                            <Text style={styles.title}>Attention Tray</Text>
                            <Text style={styles.sub}>
                                {alerts.length > 0
                                    ? `${alerts.length} active alert${alerts.length > 1 ? 's' : ''}`
                                    : 'All clear'}
                            </Text>
                        </View>
                    </View>
                    
                    {alerts.length > 0 && (
                        <TouchableOpacity style={styles.clearTrayBtn} onPress={handleClearTray}>
                            <Text style={styles.clearTrayBtnText}>Clear tray</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            <FlatList
                data={[...critical, ...others]}
                keyExtractor={a => a.id}
                contentContainerStyle={styles.list}
                refreshControl={
                    <RefreshControl
                        refreshing={isLoading}
                        onRefresh={refetch}
                        tintColor={Colors.p500}
                    />
                }
                ListEmptyComponent={
                    !isLoading ? (
                        <View style={styles.empty}>
                            <View style={styles.emptyIcon}>
                                <CheckCircle size={48} color={Colors.n400} strokeWidth={1.5} />
                            </View>
                            <Text style={styles.emptyTitle}>All clear</Text>
                            <Text style={styles.emptyBody}>
                                No active alerts. Red flags, low compliance, and pending reviews will appear here.
                            </Text>
                        </View>
                    ) : null
                }
                renderItem={renderAlert}
            />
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
    clearTrayBtn: {
        backgroundColor: Colors.n800,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderRadius: Radius.md,
        borderWidth: 1,
        borderColor: Colors.n700,
    },
    clearTrayBtnText: {
        color: Colors.white,
        fontSize: FontSize.sm,
        fontWeight: FontWeight.semibold,
    },
    list: { padding: Spacing.xl, paddingBottom: 80, gap: Spacing.md },
    empty: { alignItems: 'center', paddingTop: Spacing.xxxl, gap: Spacing.md },
    emptyIcon: { },
    emptyTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n700 },
    emptyBody: { fontSize: FontSize.sm, color: Colors.n400, textAlign: 'center', lineHeight: 22 },
    alertCard: { overflow: 'hidden', padding: 0 },
    alertHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        padding: Spacing.md,
    },
    alertIcon: {  },
    alertSeverity: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, textTransform: 'uppercase', letterSpacing: 0.5, flex: 1 },
    alertTime: { fontSize: FontSize.xs, color: Colors.n500 },
    alertBody: { padding: Spacing.lg, gap: Spacing.sm },
    alertTitle: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.n900 },
    alertBodyText: { fontSize: FontSize.sm, color: Colors.n600, lineHeight: 20 },
    alertPatientRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: Colors.p50,
        borderRadius: Radius.sm,
        padding: Spacing.sm,
    },
    alertPatientText: { fontSize: FontSize.sm, color: Colors.p700, fontWeight: FontWeight.medium },
    alertActions: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.sm },
    resolveBtn: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
        borderRadius: Radius.md,
        backgroundColor: Colors.p500,
    },
    resolveBtnText: { color: Colors.white, fontSize: FontSize.xs, fontWeight: FontWeight.bold },
    dismissBtn: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.xs,
        borderRadius: Radius.md,
        borderWidth: 1,
        borderColor: Colors.n200,
    },
    dismissBtnText: { color: Colors.n500, fontSize: FontSize.xs },
})