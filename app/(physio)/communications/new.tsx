import React, { useState } from 'react'
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity, TextInput, Alert,
    KeyboardAvoidingView, Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../../src/components/ui/Button'
import { Card } from '../../../src/components/ui/Card'
import { SttButton } from '../../../src/components/ui/SttButton'
import {
    Colors, FontSize, FontWeight,
    Spacing, Radius, Shadow,
} from '../../../src/theme'
import { api } from '../../../src/api/client'
import { Mail, BarChart2, Flag, ClipboardList, Calendar, Smartphone } from 'lucide-react-native'

// ─── LETTER TEMPLATES ────────────────────────────────────────
const PLATFORM_TEMPLATES = [
    {
        id: 'referral',
        name: 'Referral letter',
        icon: Mail,
        subject: 'Physiotherapy Referral — [Patient Name]',
        body: `Dear Colleague,

I am writing to refer [Patient Name], who is under my physiotherapy care for [condition].

Clinical summary:
[Brief clinical summary including subjective findings, objective assessment findings, and current treatment]

Current status:
[Current functional status and progress]

Reason for referral:
[Why you are referring and what you need from the colleague]

I would appreciate your assessment and management recommendations.

Please do not hesitate to contact me if you require any further information.

Yours sincerely,`,
    },
    {
        id: 'progress',
        name: 'Progress report',
        icon: BarChart2,
        subject: 'Physiotherapy Progress Report — [Patient Name]',
        body: `Dear [Recipient],

This letter provides a progress report for [Patient Name] who is receiving physiotherapy treatment under my care.

Presenting condition:
[Brief description of the patient's presenting condition]

Treatment provided:
[Summary of treatment administered to date]

Current progress:
[Description of patient's progress, functional improvements, and current status]

Outcome measure results:
[List any validated outcome measure scores]

Goals:
[Short-term and long-term goals and current status against each goal]

Plan:
[Planned continuation of treatment]

Yours sincerely,`,
    },
    {
        id: 'discharge',
        name: 'Discharge letter',
        icon: Flag,
        subject: 'Physiotherapy Discharge Summary — [Patient Name]',
        body: `Dear [Recipient],

I am writing to inform you that [Patient Name] has been discharged from physiotherapy following successful completion of their treatment programme.

Presenting condition:
[Initial presenting condition]

Treatment received:
[Summary of treatment provided during the episode of care]

Outcome:
[Final functional status, outcome measure results, achievement of goals]

Home programme:
[Description of ongoing home exercise programme]

Advice at discharge:
[Self-management advice and red flag advice given]

Please re-refer should symptoms recur or worsen.

Yours sincerely,`,
    },
    {
        id: 'insurance',
        name: 'Insurance / medical report',
        icon: ClipboardList,
        subject: 'Medical Report — [Patient Name] — [Date]',
        body: `TO WHOM IT MAY CONCERN

Patient: [Patient Name]
Date of birth: [DOB]
Report date: [Date]

CLINICAL HISTORY
[Presenting condition and history]

FINDINGS
[Objective clinical findings from assessment]

DIAGNOSIS / CLINICAL IMPRESSION
[Clinical impression and working diagnosis]

TREATMENT
[Treatment provided]

PROGNOSIS
[Expected recovery timeline and prognosis]

WORK CAPACITY
[Current work capacity and any restrictions]

This report has been prepared for insurance/medico-legal purposes based on clinical records and examination.`,
    },
    {
        id: 'appointment_reminder',
        name: 'Appointment reminder',
        icon: Calendar,
        subject: 'Appointment Reminder — PhysioData',
        body: `Dear [Patient Name],

This is a reminder that you have a physiotherapy appointment scheduled.

Please remember to:
- Arrive 5 minutes before your appointment time
- Wear comfortable clothing that allows access to the area being treated
- Bring any relevant medical documents or imaging results
- Continue your home exercise programme as prescribed

If you need to cancel or reschedule, please contact us as soon as possible.

We look forward to seeing you.`,
    },
]

// ─── CHANNEL TOGGLE ──────────────────────────────────────────
function ChannelToggle({
    value, onChange,
}: { value: 'EMAIL' | 'SMS'; onChange: (v: 'EMAIL' | 'SMS') => void }) {
    return (
        <View style={ct.wrap}>
            {[
                { val: 'EMAIL' as const, label: 'Email', icon: Mail, desc: 'Full letter with formatting' },
                { val: 'SMS' as const, label: 'SMS', icon: Smartphone, desc: 'Short text message' },
            ].map(opt => (
                <TouchableOpacity
                    key={opt.val}
                    style={[ct.btn, value === opt.val && ct.btnOn]}
                    onPress={() => onChange(opt.val)}
                    activeOpacity={0.8}
                >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: 2 }}>
                        <opt.icon size={18} color={value === opt.val ? Colors.p700 : Colors.n800} />
                        <Text style={[ct.label, value === opt.val && ct.labelOn]}>{opt.label}</Text>
                    </View>
                    <Text style={ct.desc}>{opt.desc}</Text>
                </TouchableOpacity>
            ))}
        </View>
    )
}
const ct = StyleSheet.create({
    wrap: { flexDirection: 'row', gap: Spacing.md },
    btn: {
        flex: 1,
        padding: Spacing.lg,
        borderRadius: Radius.lg,
        borderWidth: 2,
        borderColor: Colors.n200,
        backgroundColor: Colors.white,
        gap: 4,
        ...Shadow.sm,
    },
    btnOn: { borderColor: Colors.p500, backgroundColor: Colors.p50 },
    label: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.n800 },
    labelOn: { color: Colors.p800 },
    desc: { fontSize: FontSize.xs, color: Colors.n500 },
})

// ─── MAIN SCREEN ─────────────────────────────────────────────
export default function CommunicationNew() {
    const { patientId } = useLocalSearchParams<{ patientId: string }>()
    const queryClient = useQueryClient()

    const [channel, setChannel] = useState<'EMAIL' | 'SMS'>('EMAIL')
    const [subject, setSubject] = useState('')
    const [body, setBody] = useState('')
    const [activeTemplate, setActiveTemplate] = useState<string | null>(null)

    const { data: patientRecord } = useQuery({
        queryKey: ['patient-record', patientId],
        queryFn: async () => (await api.get(`/physio/patients/${patientId}`)).data,
        enabled: !!patientId,
    })

    const patientName = patientRecord?.profile?.fullName ?? 'the patient'

    const applyTemplate = (template: typeof PLATFORM_TEMPLATES[0]) => {
        setActiveTemplate(template.id)
        setSubject(template.subject.replace('[Patient Name]', patientName))
        setBody(template.body.replace(/\[Patient Name\]/g, patientName))
        if (template.id === 'appointment_reminder') {
            setBody(prev => prev.replace('[Patient Name]', patientName))
        }
    }

    const sendMutation = useMutation({
        mutationFn: async () =>
            api.post('/physio/communications', {
                patientId,
                subject,
                bodyContent: body,
                deliveryChannel: channel,
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['physio-communications'] })
            Alert.alert(
                'Sent',
                `Your message has been sent to ${patientName} via ${channel === 'EMAIL' ? 'email' : 'SMS'}.`,
                [{ text: 'OK', onPress: () => router.back() }]
            )
        },
        onError: (err: any) => {
            Alert.alert('Could not send', err?.response?.data?.message ?? 'Please check the patient has a valid contact method registered.')
        },
    })

    const onSend = () => {
        if (!subject.trim() && channel === 'EMAIL') {
            Alert.alert('Subject is required for email')
            return
        }
        if (!body.trim()) {
            Alert.alert('Message body cannot be empty')
            return
        }
        Alert.alert(
            `Send via ${channel === 'EMAIL' ? 'email' : 'SMS'}?`,
            `Send this message to ${patientName}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Send', onPress: () => sendMutation.mutate() },
            ]
        )
    }

    const charCount = body.length
    const smsWarning = channel === 'SMS' && charCount > 160

    return (
        <SafeAreaView style={styles.safe}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Text style={styles.backText}>← Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>New Message</Text>
                <TouchableOpacity
                    onPress={onSend}
                    style={[styles.sendBtn, (!body.trim()) && styles.sendBtnDisabled]}
                    disabled={!body.trim() || sendMutation.isPending}
                >
                    <Text style={styles.sendBtnText}>
                        {sendMutation.isPending ? 'Sending…' : 'Send'}
                    </Text>
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* Patient info */}
                    <View style={styles.toRow}>
                        <Text style={styles.toLabel}>To:</Text>
                        <Text style={styles.toName}>{patientName}</Text>
                    </View>

                    {/* Channel selector */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Delivery method</Text>
                        <ChannelToggle value={channel} onChange={setChannel} />
                        {channel === 'SMS' && (
                            <Card style={styles.smsWarningCard}>
                                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.xs }}>
                                    <Smartphone size={16} color={Colors.info} style={{ marginTop: 2 }} />
                                    <Text style={[styles.smsWarningText, { flex: 1 }]}>
                                        SMS messages are sent to the patient's registered SMS number.
                                        Keep messages concise — standard SMS is 160 characters.
                                    </Text>
                                </View>
                            </Card>
                        )}
                    </View>

                    {/* Templates */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Quick templates</Text>
                        <Text style={styles.sectionSub}>Tap to load — then edit as needed</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.templateScroll}>
                            {PLATFORM_TEMPLATES.map(t => (
                                <TouchableOpacity
                                    key={t.id}
                                    style={[styles.templateChip, activeTemplate === t.id && styles.templateChipOn]}
                                    onPress={() => applyTemplate(t)}
                                    activeOpacity={0.8}
                                >
                                    <View style={styles.templateIconWrap}>
                                        <t.icon size={18} color={activeTemplate === t.id ? Colors.p500 : Colors.n600} />
                                    </View>
                                    <Text style={[styles.templateLabel, activeTemplate === t.id && styles.templateLabelOn]}>
                                        {t.name}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>

                    {/* Subject (email only) */}
                    {channel === 'EMAIL' && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Subject</Text>
                            <TextInput
                                style={styles.subjectInput}
                                value={subject}
                                onChangeText={setSubject}
                                placeholder="e.g. Physiotherapy Progress Report — Emeka Adeyemi"
                                placeholderTextColor={Colors.n400}
                            />
                        </View>
                    )}

                    {/* Body */}
                    <View style={styles.section}>
                        <View style={styles.bodyHeader}>
                            <Text style={styles.sectionTitle}>
                                {channel === 'EMAIL' ? 'Letter body' : 'Message'}
                            </Text>
                            <SttButton
                                compact
                                context="patient_communication"
                                onTranscript={t => setBody(prev => prev ? `${prev}\n${t}` : t)}
                            />
                        </View>
                        <TextInput
                            style={[
                                styles.bodyInput,
                                channel === 'SMS' && styles.bodyInputSms,
                            ]}
                            value={body}
                            onChangeText={setBody}
                            placeholder={
                                channel === 'EMAIL'
                                    ? "Dear [Patient Name],\n\nYour message here...\n\nYours sincerely,"
                                    : "Type your SMS message here..."
                            }
                            placeholderTextColor={Colors.n400}
                            multiline
                            textAlignVertical="top"
                        />
                        <View style={styles.charCountRow}>
                            <Text style={[styles.charCount, smsWarning && styles.charCountWarn]}>
                                {charCount} characters
                                {channel === 'SMS' && ` · ${Math.ceil(charCount / 160)} SMS part${Math.ceil(charCount / 160) > 1 ? 's' : ''}`}
                            </Text>
                            {smsWarning && (
                                <Text style={styles.charWarn}>Over 160 — multiple SMS charged</Text>
                            )}
                        </View>
                    </View>

                    {/* Preview */}
                    {body.trim() && channel === 'EMAIL' && (
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Preview</Text>
                            <Card style={styles.previewCard}>
                                <View style={styles.previewHeader}>
                                    <View style={styles.previewLogoMark}>
                                        <Text style={styles.previewLogoText}>P</Text>
                                    </View>
                                    <View>
                                        <Text style={styles.previewPractice}>
                                            {patientRecord?.profile?.physiotherapist?.practiceName ?? 'PhysioData Africa'}
                                        </Text>
                                        <Text style={styles.previewPracticeType}>Physiotherapy Practice</Text>
                                    </View>
                                </View>
                                {subject && <Text style={styles.previewSubject}>{subject}</Text>}
                                <Text style={styles.previewBody}>{body}</Text>
                                <Text style={styles.previewFooter}>
                                    Sent via PhysioData Africa · Confidential
                                </Text>
                            </Card>
                        </View>
                    )}

                    {/* Send */}
                    <Button
                        label={`Send via ${channel === 'EMAIL' ? 'email' : 'SMS'} →`}
                        onPress={onSend}
                        loading={sendMutation.isPending}
                        disabled={!body.trim()}
                        size="lg"
                        style={{ marginTop: Spacing.md }}
                    />

                </ScrollView>
            </KeyboardAvoidingView>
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
    sendBtn: {
        backgroundColor: Colors.p500,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.xs,
        borderRadius: Radius.full,
    },
    sendBtnDisabled: { backgroundColor: Colors.n600 },
    sendBtnText: { color: Colors.white, fontSize: FontSize.sm, fontWeight: FontWeight.bold },

    scroll: { flexGrow: 1, padding: Spacing.xl, paddingBottom: 80, gap: Spacing.xl },

    toRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        backgroundColor: Colors.white,
        borderRadius: Radius.lg,
        padding: Spacing.lg,
        borderWidth: 1,
        borderColor: Colors.n200,
    },
    toLabel: { fontSize: FontSize.sm, color: Colors.n500, fontWeight: FontWeight.semibold, width: 28 },
    toName: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.n900 },

    section: { gap: Spacing.md },
    sectionTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.n900 },
    sectionSub: { fontSize: FontSize.xs, color: Colors.n500, marginTop: -Spacing.xs },

    smsWarningCard: { backgroundColor: Colors.infoBg, borderColor: Colors.info },
    smsWarningText: { fontSize: FontSize.sm, color: Colors.info, lineHeight: 20 },

    templateScroll: { maxHeight: 90 },
    templateChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderRadius: Radius.lg,
        borderWidth: 1.5,
        borderColor: Colors.n200,
        backgroundColor: Colors.white,
        marginRight: Spacing.sm,
        ...Shadow.sm,
    },
    templateChipOn: { borderColor: Colors.p500, backgroundColor: Colors.p50 },
    templateIconWrap: { flexShrink: 0 },
    templateLabel: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.n700 },
    templateLabelOn: { color: Colors.p800 },

    subjectInput: {
        borderWidth: 1.5,
        borderColor: Colors.n300,
        borderRadius: Radius.md,
        padding: Spacing.md,
        fontSize: FontSize.base,
        color: Colors.n900,
        backgroundColor: Colors.white,
        fontWeight: FontWeight.medium,
    },

    bodyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    bodyInput: {
        borderWidth: 1.5,
        borderColor: Colors.n300,
        borderRadius: Radius.md,
        padding: Spacing.md,
        fontSize: FontSize.base,
        color: Colors.n900,
        backgroundColor: Colors.white,
        minHeight: 280,
        lineHeight: 24,
        fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    },
    bodyInputSms: { minHeight: 140, fontFamily: undefined },
    charCountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    charCount: { fontSize: FontSize.xs, color: Colors.n400 },
    charCountWarn: { color: Colors.warning },
    charWarn: { fontSize: FontSize.xs, color: Colors.danger, fontWeight: FontWeight.semibold },

    previewCard: { backgroundColor: Colors.white, overflow: 'hidden', padding: 0 },
    previewHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.md,
        backgroundColor: Colors.p900,
        padding: Spacing.xl,
    },
    previewLogoMark: {
        width: 36, height: 36,
        borderRadius: 8,
        backgroundColor: Colors.p500,
        alignItems: 'center',
        justifyContent: 'center',
    },
    previewLogoText: { color: Colors.white, fontWeight: FontWeight.bold, fontSize: 16 },
    previewPractice: { color: Colors.white, fontWeight: FontWeight.bold, fontSize: FontSize.base },
    previewPracticeType: { color: Colors.p300, fontSize: FontSize.xs },
    previewSubject: {
        fontSize: FontSize.base,
        fontWeight: FontWeight.bold,
        color: Colors.n900,
        padding: Spacing.xl,
        borderBottomWidth: 1,
        borderBottomColor: Colors.n100,
        paddingBottom: Spacing.lg,
    },
    previewBody: {
        fontSize: FontSize.sm,
        color: Colors.n800,
        lineHeight: 24,
        padding: Spacing.xl,
    },
    previewFooter: {
        fontSize: FontSize.xs,
        color: Colors.n400,
        padding: Spacing.xl,
        borderTopWidth: 1,
        borderTopColor: Colors.n100,
        paddingTop: Spacing.md,
    },
})