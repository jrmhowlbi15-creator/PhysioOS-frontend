import React, { useState, useRef } from 'react'
import {
    TouchableOpacity, Text, StyleSheet,
    View, Animated, Alert, ActivityIndicator,
} from 'react-native'
import { Audio } from 'expo-av'
import * as FileSystem from 'expo-file-system'
import { Mic, Square, Circle } from 'lucide-react-native'

import { Colors, Spacing, Radius, FontSize, FontWeight } from '../../theme'
import { api } from '../../api/client'

interface SttButtonProps {
    onTranscript: (text: string) => void
    language?: 'en' | 'yo' | 'ig' | 'ha'
    context?: string
    compact?: boolean
}

export function SttButton({
    onTranscript,
    language = 'en',
    context = 'clinical_note',
    compact = false,
}: SttButtonProps) {
    const [recording, setRecording] = useState<Audio.Recording | null>(null)
    const [isRecording, setIsRecording] = useState(false)
    const [isProcessing, setIsProcessing] = useState(false)
    const pulseAnim = useRef(new Animated.Value(1)).current
    const pulseLoop = useRef<Animated.CompositeAnimation | null>(null)

    const startPulse = () => {
        pulseLoop.current = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.3, duration: 600, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1.0, duration: 600, useNativeDriver: true }),
            ])
        )
        pulseLoop.current.start()
    }

    const stopPulse = () => {
        pulseLoop.current?.stop()
        Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 100,
            useNativeDriver: true,
        }).start()
    }

    const startRecording = async () => {
        try {
            const { status } = await Audio.requestPermissionsAsync()
            if (status !== 'granted') {
                Alert.alert(
                    'Microphone permission needed',
                    'Please allow microphone access in your device settings to use voice input.'
                )
                return
            }

            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
            })

            const { recording } = await Audio.Recording.createAsync(
                Audio.RecordingOptionsPresets.HIGH_QUALITY
            )

            setRecording(recording)
            setIsRecording(true)
            startPulse()
        } catch (err) {
            console.error('Recording start error:', err)
            Alert.alert('Could not start recording', 'Please try again.')
        }
    }

    const stopRecording = async () => {
        if (!recording) return

        setIsRecording(false)
        stopPulse()
        setIsProcessing(true)

        try {
            await recording.stopAndUnloadAsync()
            const uri = recording.getURI()
            setRecording(null)

            if (!uri) throw new Error('No audio file produced')

            // Read audio as base64
            const base64Audio = await FileSystem.readAsStringAsync(uri, {
                encoding: 'base64',
            })

            // Clean up temp file immediately (NDPA compliance)
            await FileSystem.deleteAsync(uri, { idempotent: true })

            // Send to backend STT endpoint
            const res = await api.post('/stt/transcribe', {
                audioBase64: base64Audio,
                language,
                sessionContext: context,
            })

            if (res.data?.transcript) {
                onTranscript(res.data.transcript)
            }
            // If no transcript — silently do nothing, let user type
        } catch (err: any) {
            // STT is optional enhancement — fail silently
            // Do not show error to avoid disrupting clinical workflow
            console.error('STT error:', err?.message)
        } finally {
            setIsProcessing(false)
        }
    }

    const handlePress = () => {
        if (isProcessing) return
        if (isRecording) {
            stopRecording()
        } else {
            startRecording()
        }
    }

    // ── COMPACT MODE (inline icon button) ──────────────────────
    if (compact) {
        return (
            <TouchableOpacity
                onPress={handlePress}
                activeOpacity={0.8}
                style={[
                    styles.compactBtn,
                    isRecording && styles.compactBtnRecording,
                    isProcessing && styles.compactBtnProcessing,
                ]}
            >
                {isProcessing ? (
                    <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                    <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                        {isRecording ? (
                            <Square size={14} color={Colors.n900} fill={Colors.n900} />
                        ) : (
                            <Mic size={14} color={Colors.n900} />
                        )}
                    </Animated.View>
                )}
            </TouchableOpacity>
        )
    }

    // ── FULL MODE (labelled button) ─────────────────────────────
    return (
        <View style={styles.wrap}>
            <TouchableOpacity
                onPress={handlePress}
                activeOpacity={0.8}
                style={[
                    styles.btn,
                    isRecording && styles.btnRecording,
                    isProcessing && styles.btnProcessing,
                ]}
            >
                {isProcessing ? (
                    <>
                        <ActivityIndicator size="small" color={Colors.white} />
                        <Text style={styles.btnLabel}>Processing...</Text>
                    </>
                ) : (
                    <>
                        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                            {isRecording ? (
                                <Square size={15} color={Colors.white} fill={Colors.white} />
                            ) : (
                                <Mic size={15} color={Colors.n900} />
                            )}
                        </Animated.View>
                        <Text style={[
                            styles.btnLabel,
                            isRecording && styles.btnLabelRecording,
                        ]}>
                            {isRecording ? 'Tap to stop' : 'Tap to dictate'}
                        </Text>
                    </>
                )}
            </TouchableOpacity>

            {isRecording && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
                    <Circle size={8} color={Colors.danger} fill={Colors.danger} />
                    <Text style={styles.recordingHint}>
                        Recording — speak clearly, then tap to stop
                    </Text>
                </View>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    wrap: { gap: Spacing.xs },

    // Full button
    btn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderRadius: Radius.md,
        backgroundColor: Colors.n100,
        borderWidth: 1,
        borderColor: Colors.n200,
        alignSelf: 'flex-start',
    },
    btnRecording: { backgroundColor: Colors.danger, borderColor: Colors.danger },
    btnProcessing: { backgroundColor: Colors.n500, borderColor: Colors.n500 },
    btnIcon: { fontSize: 15 },
    btnLabel: {
        fontSize: FontSize.xs,
        fontWeight: FontWeight.semibold,
        color: Colors.n600,
    },
    btnLabelRecording: { color: Colors.white },

    recordingHint: {
        fontSize: FontSize.xs,
        color: Colors.danger,
        fontWeight: FontWeight.semibold,
    },

    // Compact button
    compactBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: Colors.n100,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: Colors.n200,
    },
    compactBtnRecording: { backgroundColor: Colors.danger, borderColor: Colors.danger },
    compactBtnProcessing: { backgroundColor: Colors.n400, borderColor: Colors.n400 },
    compactIcon: { fontSize: 14 },
})