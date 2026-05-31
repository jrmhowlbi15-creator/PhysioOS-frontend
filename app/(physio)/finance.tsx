import React from 'react'
import {
    View, Text, StyleSheet, ScrollView,
    FlatList, RefreshControl, TouchableOpacity, Platform
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useQuery } from '@tanstack/react-query'
import { CreditCard, Menu } from 'lucide-react-native'
import { useNavigation } from 'expo-router'
import { Card } from '../../src/components/ui/Card'
import { Badge } from '../../src/components/ui/Badge'
import {
    Colors, FontSize, FontWeight, Spacing, Radius, Shadow,
} from '../../src/theme'
import { api } from '../../src/api/client'

function SummaryCard({ label, value, sub, color }: {
    label: string; value: string; sub?: string; color?: string
}) {
    return (
        <Card style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>{label}</Text>
            <Text style={[styles.summaryValue, color ? { color } : {}]}>{value}</Text>
            {sub && <Text style={styles.summarySub}>{sub}</Text>}
        </Card>
    )
}

export default function FinanceScreen() {
    const navigation = useNavigation()
    const { data: summary, isLoading: loadingSummary, refetch: refetchSummary } = useQuery({
        queryKey: ['finance-summary'],
        queryFn: async () => (await api.get('/physio/finance/summary')).data,
    })

    const { data: invoicesData, isLoading: loadingInvoices, refetch: refetchInvoices } = useQuery({
        queryKey: ['physio-invoices'],
        queryFn: async () => (await api.get('/physio/invoices', { params: { limit: 30 } })).data,
    })

    const invoices = invoicesData?.data ?? []
    const isLoading = loadingSummary || loadingInvoices

    const refetch = () => { refetchSummary(); refetchInvoices() }

    return (
        <SafeAreaView style={styles.safe}>
            <View style={styles.header}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.lg }}>
                    {Platform.OS !== 'web' && (
                        <TouchableOpacity onPress={() => {}}>
                            <Menu size={24} color={Colors.white} strokeWidth={1.5} />
                        </TouchableOpacity>
                    )}
                    <View>
                        <Text style={styles.title}>Finance</Text>
                        <Text style={styles.sub}>Practice revenue overview</Text>
                    </View>
                </View>
            </View>

            <ScrollView
                contentContainerStyle={styles.scroll}
                refreshControl={
                    <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={Colors.p500} />
                }
            >
                {/* Summary grid */}
                {summary && (
                    <View style={styles.summaryGrid}>
                        <SummaryCard
                            label="This week"
                            value={`₦${Number(summary.weekRevenue ?? 0).toLocaleString()}`}
                            color={Colors.p500}
                        />
                        <SummaryCard
                            label="This month"
                            value={`₦${Number(summary.monthRevenue ?? 0).toLocaleString()}`}
                            color={Colors.p500}
                        />
                        <SummaryCard
                            label="Outstanding"
                            value={`₦${Number(summary.outstandingTotal ?? 0).toLocaleString()}`}
                            sub={`${summary.pendingCount ?? 0} invoices`}
                            color={Colors.warning}
                        />
                        <SummaryCard
                            label="Overdue"
                            value={`${summary.overdueCount ?? 0}`}
                            sub="invoices"
                            color={Colors.danger}
                        />
                    </View>
                )}

                {/* Invoice breakdown pills */}
                {summary && (
                    <Card style={styles.breakdownCard}>
                        <Text style={styles.breakdownTitle}>Invoice breakdown</Text>
                        <View style={styles.breakdownRow}>
                            {[
                                { label: 'Total', value: summary.invoiceCount ?? 0, color: Colors.n700 },
                                { label: 'Paid', value: summary.paidCount ?? 0, color: Colors.p500 },
                                { label: 'Pending', value: summary.pendingCount ?? 0, color: Colors.warning },
                                { label: 'Overdue', value: summary.overdueCount ?? 0, color: Colors.danger },
                            ].map(item => (
                                <View key={item.label} style={styles.breakdownStat}>
                                    <Text style={[styles.breakdownNum, { color: item.color }]}>
                                        {item.value}
                                    </Text>
                                    <Text style={styles.breakdownLabel}>{item.label}</Text>
                                </View>
                            ))}
                        </View>
                    </Card>
                )}

                {/* Recent invoices */}
                <Text style={styles.sectionTitle}>Recent invoices</Text>

                {invoices.length === 0 && !isLoading ? (
                    <Card style={styles.emptyCard}>
                        <CreditCard size={40} color={Colors.n400} strokeWidth={1.5} />
                        <Text style={styles.emptyTitle}>No invoices yet</Text>
                        <Text style={styles.emptyBody}>
                            Invoices are automatically generated when you mark appointments as complete.
                        </Text>
                    </Card>
                ) : (
                    invoices.map((inv: any) => (
                        <Card key={inv.id} style={styles.invoiceCard}>
                            <View style={styles.invoiceTop}>
                                <View>
                                    <Text style={styles.invoicePatient}>
                                        {inv.patient?.fullName ?? 'Patient'}
                                    </Text>
                                    <Text style={styles.invoiceDate}>
                                        {new Date(inv.createdAt).toLocaleDateString('en-NG', {
                                            day: 'numeric', month: 'short', year: 'numeric',
                                        })} · {inv.billingMode?.replace('_', ' ')}
                                    </Text>
                                </View>
                                <View style={styles.invoiceRight}>
                                    <Text style={styles.invoiceAmount}>
                                        ₦{Number(inv.amount).toLocaleString()}
                                    </Text>
                                    <Badge
                                        label={inv.status}
                                        variant={
                                            inv.status === 'PAID' ? 'success'
                                                : inv.status === 'PENDING' ? 'warning'
                                                    : inv.status === 'OVERDUE' ? 'danger'
                                                        : 'neutral'
                                        }
                                    />
                                </View>
                            </View>
                            {inv.paidAt && (
                                <Text style={styles.paidAt}>
                                    Paid: {new Date(inv.paidAt).toLocaleDateString('en-NG')}
                                </Text>
                            )}
                        </Card>
                    ))
                )}
            </ScrollView>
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
    scroll: { padding: Spacing.xl, paddingBottom: 80, gap: Spacing.md },

    summaryGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.md,
        marginBottom: Spacing.sm,
    },
    summaryCard: {
        width: '47%',
        padding: Spacing.lg,
        gap: Spacing.xs,
    },
    summaryLabel: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.n500, textTransform: 'uppercase', letterSpacing: 0.5 },
    summaryValue: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.n900 },
    summarySub: { fontSize: FontSize.xs, color: Colors.n400 },

    breakdownCard: { padding: Spacing.xl, marginBottom: Spacing.md },
    breakdownTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.n900, marginBottom: Spacing.lg },
    breakdownRow: { flexDirection: 'row', justifyContent: 'space-around' },
    breakdownStat: { alignItems: 'center' },
    breakdownNum: { fontSize: FontSize.xl, fontWeight: FontWeight.bold },
    breakdownLabel: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3 },

    sectionTitle: {
        fontSize: FontSize.sm,
        fontWeight: FontWeight.bold,
        color: Colors.n700,
        marginBottom: Spacing.md,
        marginTop: Spacing.sm,
    },

    emptyCard: { padding: Spacing.xxl, alignItems: 'center', gap: Spacing.md },
    emptyIcon: { },
    emptyTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n700 },
    emptyBody: { fontSize: FontSize.sm, color: Colors.n400, textAlign: 'center', lineHeight: 22 },

    invoiceCard: { padding: Spacing.lg, marginBottom: Spacing.sm },
    invoiceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    invoicePatient: { fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.n900 },
    invoiceDate: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3 },
    invoiceRight: { alignItems: 'flex-end', gap: Spacing.xs },
    invoiceAmount: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n900 },
    paidAt: { fontSize: FontSize.xs, color: Colors.p500, marginTop: Spacing.sm, fontWeight: FontWeight.medium },
})