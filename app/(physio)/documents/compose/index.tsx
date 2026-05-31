import React from 'react'
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import {
    Mail, FileText, ChevronRight, Stethoscope,
} from 'lucide-react-native'
import { Card } from '../../../../src/components/ui/Card'
import { BackButton } from '../../../../src/components/ui/BackButton'
import {
    Colors, FontSize, FontWeight, Spacing, Radius,
} from '../../../../src/theme'

// ─── TEMPLATE OPTIONS ─────────────────────────────────────────
// Only the two implemented templates for the test launch.
// The other three (progress, discharge, clearance) come post-launch
// using the same form pattern.
const TEMPLATES = [
    {
        key: 'referral',
        label: 'Referral letter',
        description:
            'Refer this patient to another specialist (orthopaedic surgeon, neurologist, etc).',
        icon: Stethoscope,
        color: '#0EA5E9',
        enabled: true,
    },
    {
        key: 'letter',
        label: 'Custom letter',
        description:
            'A general letter to the patient — your own subject and message with your letterhead applied.',
        icon: Mail,
        color: '#10B981',
        enabled: true,
    },
    // ── Coming soon (Batch 2 stub — built after test launch) ─────
    {
        key: 'progress',
        label: 'Progress report',
        description: 'Summary of treatment progress for insurer, employer, or family.',
        icon: FileText,
        color: '#A855F7',
        enabled: false,
    },
    {
        key: 'discharge',
        label: 'Discharge letter',
        description: 'Final report when active treatment completes.',
        icon: FileText,
        color: '#F59E0B',
        enabled: false,
    },
    {
        key: 'clearance',
        label: 'Medical clearance',
        description: 'Fitness-to-return-to-work or sport certificate.',
        icon: FileText,
        color: '#EF4444',
        enabled: false,
    },
] as const

// ─── MAIN SCREEN ──────────────────────────────────────────────
export default function DocumentComposeHub() {
    const { patientId } = useLocalSearchParams<{ patientId: string }>()

    const onPickTemplate = (templateKey: string) => {
        router.push(
            `/(physio)/documents/compose/${templateKey}?patientId=${patientId}` as any
        )
    }

    return (
        <SafeAreaView style= { styles.safe } >
        {/* Header */ }
        < View style = { styles.header } >
            <BackButton color={ Colors.p400 } />
                < Text style = { styles.headerTitle } > Send a document </Text>
                    < View style = {{ width: 40 }
} />
    </View>

    < ScrollView contentContainerStyle = { styles.content } >
        <Text style={ styles.intro }>
            Pick a template to compose.Your practice letterhead and logo
          will be applied automatically.
        </Text>

{
    TEMPLATES.map(template => (
        <TouchableOpacity
            key= { template.key }
            disabled = {!template.enabled}
activeOpacity = { 0.7}
onPress = {() => onPickTemplate(template.key)}
style = {{ marginBottom: Spacing.md }}
          >
    <Card style={
        [
            styles.templateCard,
            !template.enabled && styles.templateCardDisabled,
        ]
}>
    <View style={
        [
            styles.iconWrap,
            { backgroundColor: template.color + '15' }
        ]
}>
    <template.icon
                  size={ 24 }
color = { template.color }
strokeWidth = { 1.75}
    />
    </View>

    < View style = { styles.templateInfo } >
        <View style={ styles.templateLabelRow }>
            <Text style={ styles.templateLabel }> { template.label } </Text>
{
    !template.enabled && (
        <View style={ styles.soonBadge }>
            <Text style={ styles.soonBadgeText }> Soon </Text>
                </View>
                  )
}
</View>
    < Text style = { styles.templateDescription } >
        { template.description }
        </Text>
        </View>

{
    template.enabled && (
        <ChevronRight size={ 20 } color = { Colors.n400 } strokeWidth = { 1.5} />
              )
}
</Card>
    </TouchableOpacity>
        ))}
</ScrollView>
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
    headerTitle: {
        flex: 1,
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        color: Colors.white,
        textAlign: 'center',
    },

    content: {
        padding: Spacing.xxl,
        maxWidth: 720,
        width: '100%',
        alignSelf: 'center' as any,
    },

    intro: {
        fontSize: FontSize.sm,
        color: Colors.n600,
        lineHeight: 20,
        marginBottom: Spacing.xl,
    },

    templateCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.lg,
        padding: Spacing.lg,
    },
    templateCardDisabled: { opacity: 0.55 },

    iconWrap: {
        width: 48, height: 48,
        borderRadius: Radius.md,
        alignItems: 'center',
        justifyContent: 'center',
    },

    templateInfo: { flex: 1 },
    templateLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        marginBottom: 4,
    },
    templateLabel: {
        fontSize: FontSize.base,
        fontWeight: FontWeight.bold,
        color: Colors.n900,
    },
    soonBadge: {
        backgroundColor: Colors.n100,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: Radius.full,
    },
    soonBadgeText: {
        fontSize: 10,
        color: Colors.n500,
        fontWeight: FontWeight.semibold,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    templateDescription: {
        fontSize: FontSize.xs,
        color: Colors.n500,
        lineHeight: 18,
    },
})