import React, { useState } from 'react'
import {
    View, Text, StyleSheet, ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Eye, Send, AlertCircle } from 'lucide-react-native'
import { api } from '../../../../src/api/client'
import { Card } from '../../../../src/components/ui/Card'
import { Input } from '../../../../src/components/ui/Input'
import { Button } from '../../../../src/components/ui/Button'
import { BackButton } from '../../../../src/components/ui/BackButton'
import { LetterPreviewModal } from '../../../../src/components/ui/LetterPreviewModal'
import {
    Colors, FontSize, FontWeight, Spacing, Radius,
} from '../../../../src/theme'

// ─── MAIN SCREEN ──────────────────────────────────────────────
export default function CustomLetterCompose() {
    const { patientId } = useLocalSearchParams<{ patientId: string }>()
    const queryClient = useQueryClient()

    // Fetch patient for header context
    const { data: patient } = useQuery({
        queryKey: ['patient-record', patientId],
        queryFn: async () =>
            (await api.get(`/physio/patients/${patientId}`)).data,
        enabled: !!patientId,
    })

    // ─── Form state ───────────────────────────────────────────
    const [subject, setSubject] = useState('')
    const [body, setBody] = useState('')
    const [signoff, setSignoff] = useState('')

    const [validationError, setValidationError] = useState<string | null>(null)
    const [previewOpen, setPreviewOpen] = useState(false)

    // ─── Payload builder ──────────────────────────────────────
    const buildPayload = () => ({
        patientId,
        template: 'letter' as const,
        data: {
            subject: subject.trim(),
            body: body.trim(),
            signoff: signoff.trim() || null,
        },
    })

    const validate = (): string | null => {
        if (!subject.trim()) return 'Please enter a subject for the letter.'
        if (!body.trim()) return 'Please enter the letter body.'
        return null
    }

    // ─── Preview action ───────────────────────────────────────
    const onPreview = () => {
        const err = validate()
        if (err) {
            setValidationError(err)
            return
        }
        setValidationError(null)
        setPreviewOpen(true)
    }

    // ─── Send mutation ────────────────────────────────────────
    const sendMutation = useMutation({
        mutationFn: async () => api.post('/physio/letters', buildPayload()),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patient-letters', patientId] })
            queryClient.invalidateQueries({ queryKey: ['patient-documents', patientId] })
            router.replace({
                pathname: '/(physio)/documents/sent-success' as any,
                params: { patientId, template: 'letter' },
            })
        },
        onError: (err: any) => {
            setValidationError(
                err?.response?.data?.message ?? 'Could not send the letter. Please try again.'
            )
        },
    })

    const onSend = () => {
        const err = validate()
        if (err) {
            setValidationError(err)
            return
        }
        setValidationError(null)
        sendMutation.mutate()
    }

    return (
        <SafeAreaView style={styles.safe}>
            {/* Header */}
            <View style={styles.header}>
                <BackButton color={Colors.p400} />
                <View style={styles.headerCenter}>
                    <Text style={styles.headerTitle}>Custom letter</Text>
                    {patient?.profile?.fullName && (
                        <Text style={styles.headerSubtitle}>
                            To {patient.profile.fullName}
                        </Text>
                    )}
                </View>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>

                {/* Subject */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Subject</Text>
                    <Card style={styles.card}>
                        <Input
                            label="Subject *"
                            value={subject}
                            onChangeText={setSubject}
                            placeholder="e.g. Treatment progress update"
                        />
                    </Card>
                </View>

                {/* Body */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Message</Text>
                    <Card style={styles.card}>
                        <Input
                            label="Letter body *"
                            value={body}
                            onChangeText={setBody}
                            placeholder="Write your letter here. Separate paragraphs with a blank line — like in a normal email."
                            multiline
                            style={{ minHeight: 240, textAlignVertical: 'top' as any }}
                        />
                        <Text style={styles.hint}>
                            Tip: Press Enter twice between paragraphs to create new paragraphs
                            in the final PDF.
                        </Text>
                    </Card>
                </View>

                {/* Signoff */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Signoff</Text>
                    <Card style={styles.card}>
                        <Input
                            label="Closing phrase (optional)"
                            value={signoff}
                            onChangeText={setSignoff}
                            placeholder="Yours sincerely,"
                        />
                        <Text style={styles.hint}>
                            Defaults to "Yours sincerely," if left blank. Your name and
                            practice are added automatically below this.
                        </Text>
                    </Card>
                </View>

                {/* Validation error */}
                {validationError && (
                    <View style={styles.errorBox}>
                        <AlertCircle size={16} color={Colors.danger} strokeWidth={2} />
                        <Text style={styles.errorText}>{validationError}</Text>
                    </View>
                )}

                {/* Actions */}
                <View style={styles.actions}>
                    <Button
                        label="Preview"
                        onPress={onPreview}
                        variant="secondary"
                        size="lg"
                        icon={<Eye size={18} color={Colors.p500} strokeWidth={2} />}
                        style={{ flex: 1 }}
                    />
                    <Button
                        label={sendMutation.isPending ? 'Sending…' : 'Send to patient'}
                        onPress={onSend}
                        loading={sendMutation.isPending}
                        size="lg"
                        icon={<Send size={18} color={Colors.white} strokeWidth={2} />}
                        style={{ flex: 1 }}
                    />
                </View>

                <Text style={styles.disclaimer}>
                    The patient will receive an email notification and the document
                    will appear in their PhysioData inbox.
                </Text>
            </ScrollView>

            {/* Preview modal */}
            <LetterPreviewModal
                visible={previewOpen}
                onClose={() => setPreviewOpen(false)}
                payload={previewOpen ? buildPayload() : null}
            />
        </SafeAreaView>
    )
}

// ─── STYLES ───────────────────────────────────────────────────
const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.background },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Spacing.xxl,
        paddingVertical: Spacing.lg,
        backgroundColor: Colors.n900,
        gap: Spacing.md,
    },
    headerCenter: { flex: 1, alignItems: 'center' },
    headerTitle: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        color: Colors.white,
    },
    headerSubtitle: {
        fontSize: FontSize.xs,
        color: Colors.n400,
        marginTop: 2,
    },

    content: {
        padding: Spacing.xxl,
        maxWidth: 800,
        width: '100%',
        alignSelf: 'center' as any,
        paddingBottom: 80,
    },

    section: { marginBottom: Spacing.xl },
    sectionTitle: {
        fontSize: FontSize.xs,
        fontWeight: '700',
        color: Colors.n500,
        textTransform: 'uppercase',
        letterSpacing: 0.7,
        marginBottom: Spacing.sm,
    },
    card: { padding: Spacing.lg, gap: Spacing.md },

    hint: {
        fontSize: FontSize.xs,
        color: Colors.n500,
        fontStyle: 'italic',
        lineHeight: 16,
    },

    errorBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        backgroundColor: Colors.dangerBg ?? '#FEE2E2',
        borderRadius: Radius.md,
        padding: Spacing.md,
        marginBottom: Spacing.md,
    },
    errorText: {
        flex: 1,
        fontSize: FontSize.sm,
        color: Colors.danger,
        fontWeight: FontWeight.semibold,
    },

    actions: {
        flexDirection: 'row',
        gap: Spacing.md,
        marginTop: Spacing.md,
    },

    disclaimer: {
        fontSize: FontSize.xs,
        color: Colors.n500,
        textAlign: 'center',
        marginTop: Spacing.md,
        lineHeight: 18,
    },
})