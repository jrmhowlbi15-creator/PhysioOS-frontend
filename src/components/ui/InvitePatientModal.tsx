import React, { useState } from 'react'
import {
  View, Text, StyleSheet, Modal, Pressable, Platform,
  TouchableOpacity, ActivityIndicator, Linking,
} from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { Copy, Check, X, MessageCircle, Mail, Smartphone } from 'lucide-react-native'
import { api } from '../../api/client'
import { Card } from './Card'
import { showAlert } from '../../lib/alerts'
import {
  Colors, FontSize, FontWeight, Spacing, Radius, Shadow,
} from '../../theme'

// ─── PROPS ────────────────────────────────────────────────────
interface Props {
  visible: boolean
  onClose: () => void
}

// We no longer need buildInvitationUrl since the backend returns the full URL directly.

// ─── MAIN MODAL ───────────────────────────────────────────────
export function InvitePatientModal({ visible, onClose }: Props) {
  const [copied, setCopied] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['invitation-link'],
    queryFn: async () => (await api.get('/physio/invitation-link')).data,
    enabled: visible,
  })

  const invitationUrl = data?.invitationUrl ?? ''
  const invitedCount = data?.inviteCount ?? 0
  const registeredCount = 0 // Assuming the endpoint might add this later, or it's 0 for now

  // ─── COPY TO CLIPBOARD ──────────────────────────────────────
  const handleCopy = async () => {
    if (!invitationUrl) return
    try {
      if (Platform.OS === 'web') {
        await navigator.clipboard.writeText(invitationUrl)
      } else {
        // On mobile, expo-clipboard is the proper choice but
        // requires the package. For now, fall back to web Clipboard
        // API if available, otherwise show the URL for manual copy.
        const Clipboard = require('@react-native-clipboard/clipboard').default
        Clipboard.setString(invitationUrl)
      }
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (e) {
      // Some environments block programmatic copy — show the URL
      showAlert('Copy failed', `Please copy this link manually:\n\n${invitationUrl}`)
    }
  }

  // ─── SHARE VIA EXTERNAL APPS ────────────────────────────────
  const shareMessage = invitationUrl
    ? `Hello! Your physiotherapist has invited you to join PhysioData. Please use this link to register:\n\n${invitationUrl}`
    : ''

  const handleShareWhatsApp = () => {
    if (!invitationUrl) return
    const url = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`
    Linking.openURL(url).catch(() => {
      showAlert('Could not open WhatsApp', 'Please make sure WhatsApp is installed or accessible.')
    })
  }

  const handleShareSMS = () => {
    if (!invitationUrl) return
    // SMS URI scheme — works on iOS and Android
    const url = Platform.OS === 'ios'
      ? `sms:&body=${encodeURIComponent(shareMessage)}`
      : `sms:?body=${encodeURIComponent(shareMessage)}`
    Linking.openURL(url).catch(() => {
      showAlert('Could not open Messages', 'Please copy the link and send manually.')
    })
  }

  const handleShareEmail = () => {
    if (!invitationUrl) return
    const subject = encodeURIComponent('Your PhysioData invitation')
    const body = encodeURIComponent(shareMessage)
    const url = `mailto:?subject=${subject}&body=${body}`
    Linking.openURL(url).catch(() => {
      showAlert('Could not open Mail', 'Please copy the link and send manually.')
    })
  }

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
            <Text style={styles.title}>Invite a patient</Text>
            <Pressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close">
              <X size={20} color={Colors.n500} strokeWidth={2} />
            </Pressable>
          </View>

          {/* Loading */}
          {isLoading && (
            <View style={styles.loadingWrap}>
              <ActivityIndicator color={Colors.p500} />
            </View>
          )}

          {!isLoading && invitationUrl && (
            <>
              {/* Link display */}
              <Text style={styles.label}>Your unique invitation link</Text>
              <View style={styles.linkBox}>
                <Text style={styles.linkText} numberOfLines={1} selectable>
                  {invitationUrl}
                </Text>
              </View>

              {/* Copy button */}
              <Pressable
                onPress={handleCopy}
                style={({ pressed }) => [
                  styles.copyBtn,
                  copied && styles.copyBtnSuccess,
                  pressed && styles.copyBtnPressed,
                ]}
              >
                {copied
                  ? <Check size={18} color={Colors.white} strokeWidth={2.5} />
                  : <Copy size={18} color={Colors.p500} strokeWidth={2} />
                }
                <Text style={[styles.copyBtnText, copied && styles.copyBtnTextSuccess]}>
                  {copied ? 'Copied!' : 'Copy link'}
                </Text>
              </Pressable>

              {/* Share row */}
              <Text style={[styles.label, { marginTop: Spacing.xl }]}>Share via</Text>
              <View style={styles.shareRow}>
                <ShareButton
                  icon={<MessageCircle size={20} color={Colors.white} strokeWidth={2} />}
                  label="WhatsApp"
                  bg="#25D366"
                  onPress={handleShareWhatsApp}
                />
                <ShareButton
                  icon={<Smartphone size={20} color={Colors.white} strokeWidth={2} />}
                  label="SMS"
                  bg={Colors.p500}
                  onPress={handleShareSMS}
                />
                <ShareButton
                  icon={<Mail size={20} color={Colors.white} strokeWidth={2} />}
                  label="Email"
                  bg={Colors.n700}
                  onPress={handleShareEmail}
                />
              </View>

              {/* Stats */}
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statNum}>{invitedCount}</Text>
                  <Text style={styles.statLabel}>Invited</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Text style={[styles.statNum, { color: Colors.p500 }]}>
                    {registeredCount}
                  </Text>
                  <Text style={styles.statLabel}>Registered</Text>
                </View>
              </View>

              {/* How it works */}
              <Text style={styles.hint}>
                Share this link with patients via WhatsApp, SMS or email.
                When they tap it, they can create their account and
                complete a pre-assessment before your first session.
              </Text>
            </>
          )}

          {!isLoading && !invitationUrl && (
            <View style={styles.errorWrap}>
              <Text style={styles.errorText}>
                Could not load your invitation link. Please try again.
              </Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  )
}

// ─── SHARE BUTTON ─────────────────────────────────────────────
function ShareButton({
  icon, label, bg, onPress,
}: {
  icon: React.ReactNode
  label: string
  bg: string
  onPress: () => void
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.shareBtn,
        { backgroundColor: bg },
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={styles.shareIcon}>{icon}</View>
      <Text style={styles.shareBtnLabel}>{label}</Text>
    </Pressable>
  )
}

// ─── STYLES ───────────────────────────────────────────────────
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  modal: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing.xxl,
    ...Shadow.md,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.n900,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.n100,
  },

  loadingWrap: { padding: Spacing.xxxl ?? 40, alignItems: 'center' },

  label: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.n500,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: Spacing.sm,
  },

  linkBox: {
    backgroundColor: Colors.n50,
    borderWidth: 1,
    borderColor: Colors.n200,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  linkText: {
    fontSize: FontSize.sm,
    color: Colors.n800,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },

  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: Colors.p500,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
  },
  copyBtnSuccess: {
    backgroundColor: Colors.p500,
    borderColor: Colors.p500,
  },
  copyBtnPressed: { opacity: 0.85 },
  copyBtnText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.p500,
  },
  copyBtnTextSuccess: { color: Colors.white },

  shareRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  shareBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    gap: Spacing.xs,
  },
  shareIcon: {},
  shareBtnLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.white,
  },

  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.n50,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    marginTop: Spacing.xl,
  },
  statBox: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, backgroundColor: Colors.n200 },
  statNum: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.n900,
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.n500,
    marginTop: 2,
  },

  hint: {
    fontSize: FontSize.xs,
    color: Colors.n500,
    lineHeight: 18,
    marginTop: Spacing.md,
    textAlign: 'center',
  },

  errorWrap: { padding: Spacing.xl, alignItems: 'center' },
  errorText: {
    fontSize: FontSize.sm,
    color: Colors.danger,
    textAlign: 'center',
  },
})
