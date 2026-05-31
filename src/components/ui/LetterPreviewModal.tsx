import React, { useState } from 'react'
import {
    View, Text, StyleSheet, Modal, Pressable, Platform,
    ActivityIndicator, Linking,
} from 'react-native'
import { X, AlertCircle } from 'lucide-react-native'
import { api } from '../../api/client'
import {
    Colors, FontSize, FontWeight, Spacing, Radius, Shadow,
} from '../../theme'

// ─── PROPS ────────────────────────────────────────────────────
interface Props {
    visible: boolean
    onClose: () => void
    payload: any | null    // { template, patientId, data: {...} }
}

// ─── MAIN MODAL ───────────────────────────────────────────────
//
// Calls POST /physio/letters/preview which returns PDF binary.
// On web: renders the blob in an <iframe> using URL.createObjectURL.
// On mobile: writes blob to a temp file and opens with Linking.
// (Mobile preview is a stretch goal for the test launch since
// physios will be on web mostly. Mobile shows a simple "Open in
// browser" link as fallback.)
export function LetterPreviewModal({ visible, onClose, payload }: Props) {
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    // Generate preview when modal opens with a payload
    React.useEffect(() => {
        if (!visible || !payload) {
            // Clean up old blob URL to prevent memory leaks
            if (previewUrl && Platform.OS === 'web') {
                URL.revokeObjectURL(previewUrl)
            }
            setPreviewUrl(null)
            setError(null)
            return
        }

        let cancelled = false
        setIsLoading(true)
        setError(null)

            ; (async () => {
                try {
                    // axios with responseType blob gives us the raw PDF
                    const res = await api.post('/physio/letters/preview', payload, {
                        responseType: 'blob',
                    })
                    if (cancelled) return

                    if (Platform.OS === 'web') {
                        const url = URL.createObjectURL(res.data)
                        setPreviewUrl(url)
                    } else {
                        // Mobile fallback — for now just show a message; real mobile
                        // preview would require expo-file-system to write the blob.
                        setError(
                            'Preview is currently web-only. Use a desktop browser to preview the document, ' +
                            'or click "Send" to deliver it directly to the patient.'
                        )
                    }
                } catch (err: any) {
                    if (cancelled) return
                    // Axios with blob responseType makes error parsing awkward —
                    // the error body is a Blob too. Try to read it as text.
                    const errBody = err?.response?.data
                    let message = 'Could not generate the preview'
                    if (errBody instanceof Blob) {
                        try {
                            const text = await errBody.text()
                            const parsed = JSON.parse(text)
                            message = parsed.message ?? message
                        } catch { /* fallback to default message */ }
                    } else if (errBody?.message) {
                        message = errBody.message
                    }
                    setError(message)
                } finally {
                    if (!cancelled) setIsLoading(false)
                }
            })()

        return () => {
            cancelled = true
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [visible, payload])

    // Clean up the blob URL when modal unmounts
    React.useEffect(() => {
        return () => {
            if (previewUrl && Platform.OS === 'web') {
                URL.revokeObjectURL(previewUrl)
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.backdrop}>
                <View style={styles.modal}>
                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.title}>Preview</Text>
                        <Pressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close">
                            <X size={20} color={Colors.n600} strokeWidth={2} />
                        </Pressable>
                    </View>

                    {/* Body */}
                    <View style={styles.body}>
                        {isLoading && (
                            <View style={styles.center}>
                                <ActivityIndicator color={Colors.p500} size="large" />
                                <Text style={styles.hint}>Generating preview…</Text>
                            </View>
                        )}

                        {!isLoading && error && (
                            <View style={styles.center}>
                                <AlertCircle size={32} color={Colors.danger} strokeWidth={1.75} />
                                <Text style={styles.errorText}>{error}</Text>
                            </View>
                        )}

                        {!isLoading && !error && previewUrl && Platform.OS === 'web' && (
                            <iframe
                                src={previewUrl}
                                style={iframeStyle}
                                title="Letter preview"
                            />
                        )}
                    </View>

                    {/* Footer hint */}
                    <View style={styles.footer}>
                        <Text style={styles.footerText}>
                            This is a preview — nothing has been sent yet. Close and
                            click Send to deliver to the patient.
                        </Text>
                    </View>
                </View>
            </View>
        </Modal>
    )
}

// Inline web style — has to be a JS object since RN StyleSheet
// can't express iframe-specific properties
const iframeStyle: any = {
    width: '100%',
    height: '100%',
    border: 'none',
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
}

// ─── STYLES ───────────────────────────────────────────────────
const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        alignItems: 'center',
        justifyContent: 'center',
        padding: Spacing.lg,
    },
    modal: {
        width: '100%',
        maxWidth: 900,
        height: '90%',
        backgroundColor: Colors.white,
        borderRadius: Radius.lg,
        ...Shadow.md,
        overflow: 'hidden',
    },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.n100,
    },
    title: {
        fontSize: FontSize.md,
        fontWeight: FontWeight.bold,
        color: Colors.n900,
    },
    closeBtn: {
        width: 32, height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.n100,
    },

    body: { flex: 1, padding: Spacing.md },

    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.md,
        paddingHorizontal: Spacing.xl,
    },
    hint: {
        fontSize: FontSize.sm,
        color: Colors.n500,
    },
    errorText: {
        fontSize: FontSize.sm,
        color: Colors.danger,
        textAlign: 'center',
        lineHeight: 20,
    },

    footer: {
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.sm,
        borderTopWidth: 1,
        borderTopColor: Colors.n100,
        backgroundColor: Colors.n50,
    },
    footerText: {
        fontSize: FontSize.xs,
        color: Colors.n500,
        textAlign: 'center',
    },
})