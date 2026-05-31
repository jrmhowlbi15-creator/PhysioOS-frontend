import React from 'react'
import {
    View, Text, StyleSheet, FlatList,
    TouchableOpacity, Linking, RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { BarChart, Mail, PenTool, Upload, Dumbbell, FileText, Stethoscope } from 'lucide-react-native'
import { Card } from '../../src/components/ui/Card'
import {
    Colors, FontSize, FontWeight, Spacing, Radius,
} from '../../src/theme'
import { api } from '../../src/api/client'

const DocIconComponent = ({ type, color }: { type: string, color: string }) => {
    const props = { size: 28, color, strokeWidth: 1.5 }
    switch (type) {
        case 'scanned-prom': return <BarChart {...props} />
        case 'referral': return <Stethoscope {...props} />  // ← changed icon
        case 'letter': return <Mail {...props} />            // ← NEW
        case 'consent': return <PenTool {...props} />
        case 'export': return <Upload {...props} />
        case 'exercise': return <Dumbbell {...props} />
        case 'other':
        default: return <FileText {...props} />
    }
}

export default function PatientDocuments() {
    const { data, isLoading, refetch } = useQuery({
        queryKey: ['patient-documents'],
        queryFn: async () => (await api.get('/patient/documents')).data,
    })

    const documents = Array.isArray(data) ? data : []

    const openDocument = async (doc: any) => {
        if (doc.presignedUrl) {
            await Linking.openURL(doc.presignedUrl)
        }
    }

    return (
        <SafeAreaView style={styles.safe}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: Spacing.md }}>
                    <Text style={{ color: Colors.p500, fontSize: FontSize.base, fontWeight: '600' }}>← Back</Text>
                </TouchableOpacity>
                <Text style={styles.title}>My Documents</Text>
                <Text style={styles.sub}>Documents and assessment forms from your physiotherapist</Text>
            </View>

            <FlatList
                data={documents}
                keyExtractor={d => d.id}
                contentContainerStyle={styles.list}
                refreshControl={
                    <RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={Colors.p500} />
                }
                ListEmptyComponent={
                    !isLoading ? (
                        <View style={styles.empty}>
                            <View style={styles.emptyIcon}>
                                <FileText size={48} color={Colors.n400} strokeWidth={1.5} />
                            </View>
                            <Text style={styles.emptyTitle}>No documents yet</Text>
                            <Text style={styles.emptyBody}>
                                Documents shared by your physiotherapist will appear here.
                            </Text>
                        </View>
                    ) : null
                }
                renderItem={({ item: doc }) => (
                    <TouchableOpacity onPress={() => openDocument(doc)} activeOpacity={0.8}>
                        <Card style={styles.docCard}>
                            <View style={styles.docRow}>
                                <View style={styles.docIcon}>
                                    <DocIconComponent type={doc.documentType} color={Colors.p500} />
                                </View>
                                <View style={styles.docInfo}>
                                    <Text style={styles.docName}>{doc.displayName}</Text>
                                    <Text style={styles.docMeta}>
                                        {doc.documentType.replace('-', ' ')} ·{' '}
                                        {new Date(doc.createdAt).toLocaleDateString('en-NG', {
                                            day: 'numeric', month: 'short', year: 'numeric',
                                        })}
                                    </Text>
                                </View>
                                <Text style={styles.docArrow}>→</Text>
                            </View>
                        </Card>
                    </TouchableOpacity>
                )}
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
    list: { padding: Spacing.xl, paddingBottom: 80, gap: Spacing.md },
    empty: { alignItems: 'center', paddingTop: Spacing.xxxl, gap: Spacing.md },
    emptyIcon: {},
    emptyTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n700 },
    emptyBody: { fontSize: FontSize.sm, color: Colors.n400, textAlign: 'center', lineHeight: 22 },
    docCard: { padding: Spacing.lg },
    docRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    docIcon: { flexShrink: 0 },
    docInfo: { flex: 1 },
    docName: { fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.n900 },
    docMeta: { fontSize: FontSize.xs, color: Colors.n500, marginTop: 3 },
    docArrow: { fontSize: FontSize.lg, color: Colors.n400 },
})