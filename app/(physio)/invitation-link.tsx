import React, { useState } from 'react'
import {
  View, Text, StyleSheet, Share,
  TouchableOpacity, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { Button } from '../../src/components/ui/Button'
import { Card } from '../../src/components/ui/Card'
import {
  Colors, FontSize, FontWeight,
  Spacing, Radius, Shadow,
} from '../../src/theme'
import { api } from '../../src/api/client'
import * as Clipboard from 'expo-clipboard'
import { Check, CheckCircle, Copy } from 'lucide-react-native'

export default function InvitationLinkScreen() {
  const [copied, setCopied] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['invitation-link'],
    queryFn:  async () => {
      const res = await api.get('/physio/invitation-link')
      return res.data
    },
  })

  const handleCopy = async () => {
    if (!data?.invitationUrl) return
    await Clipboard.setStringAsync(data.invitationUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 3000)
  }

  const handleShare = async () => {
    if (!data?.invitationUrl) return
    try {
      await Share.share({
        message: `I have added you to my physiotherapy practice on PhysioData Africa.\n\nClick this link to create your patient account:\n\n${data.invitationUrl}\n\nSee you at your appointment!`,
        title:   'PhysioData Patient Invitation',
      })
    } catch {}
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>

        {/* Success header */}
        <View style={styles.successHeader}>
          <View style={styles.successIcon}>
            <CheckCircle size={52} color={Colors.p500} strokeWidth={1.5} />
          </View>
          <Text style={styles.successTitle}>Practice setup complete!</Text>
          <Text style={styles.successSub}>
            Your practice is ready. Share the link below with your patients
            to invite them to join PhysioData.
          </Text>
        </View>

        {/* Invitation link card */}
        <Card style={styles.linkCard} elevated>
          <Text style={styles.linkLabel}>Your unique patient invitation link</Text>

          <View style={styles.linkBox}>
            <Text style={styles.linkText} numberOfLines={2}>
              {isLoading ? 'Loading...' : data?.invitationUrl}
            </Text>
          </View>

          <View style={styles.linkActions}>
            <TouchableOpacity
              style={[styles.copyBtn, copied && styles.copyBtnDone]}
              onPress={handleCopy}
              activeOpacity={0.8}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {!copied && <Copy size={16} color={Colors.p500} strokeWidth={1.5} />}
                {copied && <Check size={16} color={Colors.white} strokeWidth={1.5} />}
                <Text style={[styles.copyBtnText, copied && styles.copyBtnTextDone]}>
                  {copied ? 'Copied!' : 'Copy link'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          <Button
            label="Share with patient"
            onPress={handleShare}
            style={styles.shareBtn}
          />
        </Card>

        {/* Stats */}
        <Card style={styles.statsCard}>
          <View style={styles.statRow}>
            <View style={styles.stat}>
              <Text style={styles.statNum}>{data?.inviteCount ?? 0}</Text>
              <Text style={styles.statLabel}>Patients invited</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statNum}>0</Text>
              <Text style={styles.statLabel}>Registered</Text>
            </View>
          </View>
        </Card>

        {/* How it works */}
        <View style={styles.howSection}>
          <Text style={styles.howTitle}>How it works</Text>
          {[
            { step: '1', text: 'Share this link with your patient via WhatsApp, SMS, or email' },
            { step: '2', text: 'Patient opens the link, creates their account, and completes their pre-assessment' },
            { step: '3', text: 'You receive an alert when their assessment is ready for your review' },
          ].map(item => (
            <View key={item.step} style={styles.howItem}>
              <View style={styles.howBadge}>
                <Text style={styles.howBadgeText}>{item.step}</Text>
              </View>
              <Text style={styles.howText}>{item.text}</Text>
            </View>
          ))}
        </View>

        {/* Go to dashboard */}
        <Button
          label="Go to my patient dashboard →"
          onPress={() => router.replace('/(physio)')}
          style={styles.dashBtn}
        />

      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:      { flex: 1, backgroundColor: Colors.background },
  container: {
    flex:              1,
    paddingHorizontal: Spacing.xxl,
    paddingTop:        Spacing.xxl,
    paddingBottom:     Spacing.xxl,
    gap:               Spacing.xl,
  },

  // Success
  successHeader: { alignItems: 'center', gap: Spacing.md },
  successIcon:   { marginBottom: Spacing.sm },
  successEmoji:  { },
  successTitle: {
    fontSize:   FontSize.xxl,
    fontWeight: FontWeight.bold,
    color:      Colors.n900,
    textAlign:  'center',
  },
  successSub: {
    fontSize:  FontSize.base,
    color:     Colors.n500,
    textAlign: 'center',
    lineHeight:22,
  },

  // Link card
  linkCard:    { gap: Spacing.md },
  linkLabel:   { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.n600 },
  linkBox: {
    backgroundColor: Colors.n50,
    borderRadius:    Radius.md,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     Colors.n200,
  },
  linkText:    { fontSize: FontSize.sm, color: Colors.p800, fontFamily: 'monospace' },
  linkActions: { flexDirection: 'row' },
  copyBtn: {
    flex:            1,
    padding:         Spacing.sm,
    borderRadius:    Radius.md,
    borderWidth:     1.5,
    borderColor:     Colors.p500,
    alignItems:      'center',
  },
  copyBtnDone:     { backgroundColor: Colors.p500 },
  copyBtnText:     { color: Colors.p500, fontSize: FontSize.sm, fontWeight: FontWeight.semibold },
  copyBtnTextDone: { color: Colors.white },
  shareBtn:    { marginTop: Spacing.xs },

  // Stats
  statsCard: { padding: 0, overflow: 'hidden' },
  statRow:   { flexDirection: 'row', height: 72 },
  stat: {
    flex:           1,
    alignItems:     'center',
    justifyContent: 'center',
  },
  statNum:     { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.p500 },
  statLabel:   { fontSize: FontSize.xs,  color: Colors.n500 },
  statDivider: { width: 1, backgroundColor: Colors.n200 },

  // How it works
  howSection: { gap: Spacing.md },
  howTitle:   { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.n900 },
  howItem:    { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
  howBadge: {
    width:           28,
    height:          28,
    borderRadius:    14,
    backgroundColor: Colors.p500,
    alignItems:      'center',
    justifyContent:  'center',
    flexShrink:      0,
  },
  howBadgeText: { color: Colors.white, fontWeight: FontWeight.bold, fontSize: FontSize.sm },
  howText:      { flex: 1, fontSize: FontSize.sm, color: Colors.n600, lineHeight: 20, paddingTop: 4 },

  dashBtn: { marginTop: Spacing.sm },
})