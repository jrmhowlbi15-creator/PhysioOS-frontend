import React, { useState } from 'react'
import {
    View, Text, StyleSheet, FlatList,
    TouchableOpacity, RefreshControl, Alert, Modal,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { WebView } from 'react-native-webview'
import { Card } from '../../src/components/ui/Card'
import { Badge } from '../../src/components/ui/Badge'
import { Button } from '../../src/components/ui/Button'
import {
    Colors, FontSize, FontWeight,
    Spacing, Radius, Shadow,
} from '../../src/theme'
import { api } from '../../src/api/client'
import { Check, AlertTriangle, CheckCircle, Wallet, X, ArrowLeft } from 'lucide-react-native'

// Install: npx expo install react-native-webview
// Install: npm install react-native-paystack-webview

interface Invoice {
    id: string
    amount: number
    currency: string
    billingMode: string
    status: string
    paidAt: string | null
    createdAt: string
    paystackReference: string | null
    appointment?: { confirmedDatetime: string | null }
}

// ─── PAYSTACK WEBVIEW PAYMENT ────────────────────────────────
function PaystackModal({
    invoiceId,
    onSuccess,
    onClose,
}: {
    invoiceId: string
    onSuccess: () => void
    onClose: () => void
}) {
    const [paymentUrl, setPaymentUrl] = useState<string | null>(null)
    const [accessCode, setAccessCode] = useState('')
    const [publicKey, setPublicKey] = useState('')
    const [userEmail, setUserEmail] = useState('')
    const [loading, setLoading] = useState(true)

    React.useEffect(() => {
        initPayment()
    }, [])

    const initPayment = async () => {
        try {
            const res = await api.post(`/billing/invoices/${invoiceId}/pay/initiate`)
            const { accessCode: code, paystackPublicKey, reference } = res.data

            // Build Paystack inline HTML
            const html = `
<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body { margin: 0; display: flex; align-items: center; justify-content: center; height: 100vh; background: #0F172A; }
  .loading { color: white; font-family: sans-serif; font-size: 18px; }
</style>
</head>
<body>
<div class="loading">Loading payment...</div>
<script src="https://js.paystack.co/v1/inline.js"></script>
<script>
  window.onload = function() {
    var handler = PaystackPop.setup({
      key: '${code}',
      email: 'patient@physiodata.africa',
      amount: 0,
      ref: '${reference}',
      currency: 'NGN',
      onClose: function() {
        window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'close' }))
      },
      callback: function(response) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          event: 'success',
          reference: response.reference,
          status: response.status,
        }))
      }
    })
    handler.openIframe()
  }
</script>
</body>
</html>
      `

            setPaymentUrl(html)
            setLoading(false)
        } catch (err: any) {
            Alert.alert('Payment error', 'Could not initialise payment. Please try again.')
            onClose()
        }
    }

    const handleWebViewMessage = (event: any) => {
        try {
            const data = JSON.parse(event.nativeEvent.data)
            if (data.event === 'success') {
                onSuccess()
            } else if (data.event === 'close') {
                onClose()
            }
        } catch { }
    }

    return (
        <Modal visible animationType="slide" onRequestClose={onClose}>
            <SafeAreaView style={{ flex: 1, backgroundColor: Colors.n900 }}>
                <View style={pm.header}>
                    <Text style={pm.headerTitle}>Secure Payment</Text>
                    <TouchableOpacity onPress={onClose} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <X size={14} color={Colors.n400} />
                        <Text style={pm.closeBtn}>Cancel</Text>
                    </TouchableOpacity>
                </View>
                {loading ? (
                    <View style={pm.loading}>
                        <Text style={pm.loadingText}>Preparing secure payment...</Text>
                    </View>
                ) : paymentUrl ? (
                    <WebView
                        source={{ html: paymentUrl }}
                        onMessage={handleWebViewMessage}
                        style={{ flex: 1 }}
                        javaScriptEnabled
                    />
                ) : null}
            </SafeAreaView>
        </Modal>
    )
}
const pm = StyleSheet.create({
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.n700,
    },
    headerTitle: { color: Colors.white, fontSize: FontSize.base, fontWeight: FontWeight.bold },
    closeBtn: { color: Colors.n400, fontSize: FontSize.sm },
    loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    loadingText: { color: Colors.n400, fontSize: FontSize.base },
})

// ─── INVOICE CARD ────────────────────────────────────────────
function InvoiceCard({
    invoice, onPay,
}: { invoice: Invoice; onPay: (id: string) => void }) {
    const isPending = invoice.status === 'PENDING'
    const isPaid = invoice.status === 'PAID'
    const isOverdue = invoice.status === 'OVERDUE'

    const statusVariant = isPaid ? 'success' : isPending ? 'warning' : isOverdue ? 'danger' : 'neutral'

    return (
        <Card style={[ic.card, isOverdue && ic.cardOverdue]}>
            {/* Amount */}
            <View style={ic.top}>
                <View>
                    <Text style={ic.amount}>
                        ₦{Number(invoice.amount).toLocaleString()}
                    </Text>
                    <Text style={ic.billingMode}>
                        {invoice.billingMode?.replace('_', ' ') ?? 'Session fee'}
                    </Text>
                </View>
                <Badge label={invoice.status} variant={statusVariant} />
            </View>

            {/* Date */}
            <View style={ic.meta}>
                <Text style={ic.metaLabel}>Invoice date</Text>
                <Text style={ic.metaValue}>
                    {new Date(invoice.createdAt).toLocaleDateString('en-NG', {
                        day: 'numeric', month: 'long', year: 'numeric',
                    })}
                </Text>
            </View>

            {/* Session date if available */}
            {invoice.appointment?.confirmedDatetime && (
                <View style={ic.meta}>
                    <Text style={ic.metaLabel}>Session date</Text>
                    <Text style={ic.metaValue}>
                        {new Date(invoice.appointment.confirmedDatetime).toLocaleDateString('en-NG', {
                            weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
                        })}
                    </Text>
                </View>
            )}

            {/* Paid date */}
            {isPaid && invoice.paidAt && (
                <View style={ic.paidBanner}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Check size={14} color={Colors.success} />
                        <Text style={ic.paidText}>
                            Paid on {new Date(invoice.paidAt).toLocaleDateString('en-NG', {
                                day: 'numeric', month: 'short', year: 'numeric',
                            })}
                        </Text>
                    </View>
                </View>
            )}

            {/* Overdue warning */}
            {isOverdue && (
                <View style={ic.overdueBanner}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.xs }}>
                        <AlertTriangle size={16} color={Colors.danger} />
                        <Text style={[ic.overdueText, { flex: 1 }]}>
                            This invoice is overdue. Please pay as soon as possible.
                        </Text>
                    </View>
                </View>
            )}

            {/* Pay button */}
            {(isPending || isOverdue) && (
                <Button
                    label={`Pay ₦${Number(invoice.amount).toLocaleString()} now`}
                    onPress={() => onPay(invoice.id)}
                    size="md"
                    style={{ marginTop: Spacing.md }}
                />
            )}

            {/* Reference */}
            {invoice.paystackReference && (
                <Text style={ic.reference}>
                    Ref: {invoice.paystackReference}
                </Text>
            )}
        </Card>
    )
}
const ic = StyleSheet.create({
    card: { padding: Spacing.xl, gap: Spacing.md },
    cardOverdue: { borderColor: Colors.danger, borderWidth: 2 },

    top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    amount: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.n900 },
    billingMode: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3 },

    meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    metaLabel: { fontSize: FontSize.xs, color: Colors.n500 },
    metaValue: { fontSize: FontSize.sm, color: Colors.n800, fontWeight: FontWeight.medium },

    paidBanner: {
        backgroundColor: Colors.successBg,
        borderRadius: Radius.md,
        padding: Spacing.sm,
        borderWidth: 1,
        borderColor: '#86EFAC',
    },
    paidText: { fontSize: FontSize.sm, color: Colors.success, fontWeight: FontWeight.semibold },

    overdueBanner: {
        backgroundColor: Colors.dangerBg,
        borderRadius: Radius.md,
        padding: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.danger,
    },
    overdueText: { fontSize: FontSize.sm, color: Colors.danger },

    reference: { fontSize: FontSize.xs, color: Colors.n400, fontFamily: 'monospace' },
})

// ─── MAIN SCREEN ─────────────────────────────────────────────
export default function PatientInvoices() {
    const queryClient = useQueryClient()
    const [payingInvoiceId, setPayingInvoiceId] = useState<string | null>(null)

    const { data, isLoading, refetch } = useQuery({
        queryKey: ['patient-invoices'],
        queryFn: async () => (await api.get('/patient/invoices')).data,
    })

    const invoices: Invoice[] = Array.isArray(data) ? data : []
    const pending = invoices.filter(i => ['PENDING', 'OVERDUE'].includes(i.status))
    const paid = invoices.filter(i => i.status === 'PAID')

    const outstanding = pending.reduce((s, i) => s + Number(i.amount), 0)

    const handlePaymentSuccess = () => {
        setPayingInvoiceId(null)
        queryClient.invalidateQueries({ queryKey: ['patient-invoices'] })
        Alert.alert(
            'Payment successful',
            'Your payment has been received. A receipt will be emailed to you.',
            [{ text: 'OK' }]
        )
    }

    return (
        <SafeAreaView style={styles.safe}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={[styles.backBtn, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
                    <ArrowLeft size={16} color={Colors.n400} />
                    <Text style={styles.backText}>Back</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>My Invoices</Text>
                <View style={{ width: 60 }} />
            </View>

            <FlatList
                data={[...pending, ...paid]}
                keyExtractor={i => i.id}
                contentContainerStyle={styles.list}
                refreshControl={
                    <RefreshControl
                        refreshing={isLoading}
                        onRefresh={refetch}
                        tintColor={Colors.p500}
                    />
                }
                ListHeaderComponent={
                    <View>
                        {/* Outstanding summary */}
                        {outstanding > 0 && (
                            <View style={styles.outstandingBanner}>
                                <View>
                                    <Text style={styles.outstandingLabel}>Outstanding balance</Text>
                                    <Text style={styles.outstandingAmount}>
                                        ₦{outstanding.toLocaleString()}
                                    </Text>
                                </View>
                                <Text style={styles.outstandingCount}>
                                    {pending.length} invoice{pending.length > 1 ? 's' : ''}
                                </Text>
                            </View>
                        )}

                        {outstanding === 0 && !isLoading && (
                            <View style={styles.clearBanner}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                                    <CheckCircle size={20} color={Colors.success} />
                                    <Text style={styles.clearText}>All invoices are paid</Text>
                                </View>
                            </View>
                        )}

                        {pending.length > 0 && (
                            <Text style={styles.groupTitle}>Outstanding</Text>
                        )}
                    </View>
                }
                ListEmptyComponent={
                    !isLoading ? (
                        <View style={styles.empty}>
                            <Wallet size={48} color={Colors.n400} />
                            <Text style={styles.emptyTitle}>No invoices yet</Text>
                            <Text style={styles.emptyBody}>
                                Invoices will appear here after your physiotherapy sessions.
                            </Text>
                        </View>
                    ) : null
                }
                renderItem={({ item: invoice, index }) => (
                    <View>
                        {invoice.status === 'PAID' && index > 0 &&
                            (index === 0 || ['PENDING', 'OVERDUE'].includes(invoices[index - 1]?.status)) && (
                                <Text style={styles.groupTitle}>Paid invoices</Text>
                            )}
                        <InvoiceCard
                            invoice={invoice}
                            onPay={id => setPayingInvoiceId(id)}
                        />
                    </View>
                )}
            />

            {/* Paystack payment modal */}
            {payingInvoiceId && (
                <PaystackModal
                    invoiceId={payingInvoiceId}
                    onSuccess={handlePaymentSuccess}
                    onClose={() => setPayingInvoiceId(null)}
                />
            )}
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

    list: { padding: Spacing.xl, paddingBottom: 80, gap: Spacing.md },

    outstandingBanner: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: Colors.warning,
        borderRadius: Radius.xl,
        padding: Spacing.xl,
        marginBottom: Spacing.md,
    },
    outstandingLabel: { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.8)', fontWeight: FontWeight.semibold },
    outstandingAmount: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.white, marginTop: 4 },
    outstandingCount: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.8)' },

    clearBanner: {
        backgroundColor: Colors.successBg,
        borderRadius: Radius.lg,
        padding: Spacing.lg,
        alignItems: 'center',
        marginBottom: Spacing.md,
        borderWidth: 1,
        borderColor: '#86EFAC',
    },
    clearText: { fontSize: FontSize.base, color: Colors.success, fontWeight: FontWeight.semibold },

    groupTitle: {
        fontSize: FontSize.xs,
        fontWeight: '700',
        color: Colors.n500,
        textTransform: 'uppercase',
        letterSpacing: 0.6,
        marginBottom: Spacing.xs,
        marginTop: Spacing.sm,
    },

    empty: { alignItems: 'center', paddingTop: Spacing.xxxl, gap: Spacing.md },
    emptyIcon: { fontSize: 48 },
    emptyTitle: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.n700 },
    emptyBody: { fontSize: FontSize.sm, color: Colors.n400, textAlign: 'center', lineHeight: 22 },
})