import React from 'react'
import {
    View, Text, StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { CheckCircle, ArrowLeft } from 'lucide-react-native'
import { Button } from '../../../src/components/ui/Button'
import {
    Colors, FontSize, FontWeight, Spacing, Radius,
} from '../../../src/theme'

export default function SentSuccess() {
    const { patientId, template } = useLocalSearchParams<{
        patientId: string
        template: string
    }>()

    const label = template === 'referral' ? 'referral letter' : 'letter'

    return (
        <SafeAreaView style={styles.safe}>
            <View style={styles.content}>
                <View style={styles.iconWrap}>
                    <CheckCircle size={64} color={Colors.success ?? '#10B981'} strokeWidth={1.5} />
                </View>

                <Text style={styles.title}>Sent</Text>
                <Text style={styles.description}>
                    Your {label} has been delivered to the patient's inbox.
                    {'\n\n'}
                    They will also receive an email notification with a link to view it.
                </Text>

                <View style={styles.actions}>
                    <Button
                        label="Send another document"
                        onPress={() =>
                            router.replace({
                                pathname: '/(physio)/documents/compose' as any,
                                params: { patientId },
                            })
                        }
                        variant="secondary"
                        size="lg"
                    />
                    <Button
                        label="Back to patient"
                        onPress={() =>
                            router.replace({
                                pathname: '/(physio)/patient/[patientId]' as any,
                                params: { patientId },
                            })
                        }
                        size="lg"
                        icon={<ArrowLeft size={18} color={Colors.white} strokeWidth={2} />}
                    />
                </View>
            </View>
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.background },

    content: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: Spacing.xxl,
        maxWidth: 480,
        width: '100%',
        alignSelf: 'center' as any,
    },

    iconWrap: { marginBottom: Spacing.xl },

    title: {
        fontSize: FontSize.xxl,
        fontWeight: FontWeight.bold,
        color: Colors.n900,
        marginBottom: Spacing.md,
    },
    description: {
        fontSize: FontSize.base,
        color: Colors.n600,
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: Spacing.xxxl ?? Spacing.xxl * 1.5,
    },

    actions: {
        width: '100%',
        gap: Spacing.md,
    },
})