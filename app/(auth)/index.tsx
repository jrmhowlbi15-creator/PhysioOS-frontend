import React from 'react'
import {
  View, Text, StyleSheet, Image, StatusBar
} from 'react-native'
import { router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { MapPin } from 'lucide-react-native'
import { Button } from '../../src/components/ui/Button'
import { Colors, FontSize, FontWeight, Spacing } from '../../src/theme'

export default function LandingScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.n900} />
      <View style={styles.container}>

        {/* Logo area */}
        <View style={styles.logoArea}>
          <View style={styles.logoMark}>
            <Text style={styles.logoLetter}>P</Text>
          </View>
          <Text style={styles.logoName}>PhysioData Africa</Text>
          <Text style={styles.tagline}>
            Clinical excellence for{'\n'}Nigerian physiotherapy practice
          </Text>
        </View>

        {/* Hero visual placeholder */}
        <View style={styles.heroArea}>
          <View style={styles.heroBadge}>
            <MapPin size={14} color={Colors.p300} strokeWidth={2} />
            <Text style={styles.heroBadgeText}>Built for Nigeria</Text>
          </View>
          <Text style={styles.heroText}>
            Streamlined patient management,{'\n'}
            digital assessments, and{'\n'}
            home program tracking
          </Text>
        </View>

        {/* CTA buttons */}
        <View style={styles.actions}>
          <Button
            label="I am a Physiotherapist"
            onPress={() => router.push('/(auth)/physio-login')}
            variant="primary"
            size="lg"
            style={styles.primaryBtn}
          />
          <Button
            label="I am a Patient"
            onPress={() => router.push('/(auth)/patient-login')}
            variant="secondary"
            size="lg"
            style={styles.secondaryBtn}
          />
          <Text style={styles.patientHint}>
            Patients must have received an invitation link{'\n'}
            from their physiotherapist to register
          </Text>
        </View>

      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:      { flex: 1, backgroundColor: Colors.n900 },
  container: {
    flex:            1,
    paddingHorizontal: Spacing.xxl,
    justifyContent:  'space-between',
    paddingTop:      Spacing.xxxl,
    paddingBottom:   Spacing.xxl,
  },

  // Logo
  logoArea:   { alignItems: 'center', gap: Spacing.md },
  logoMark: {
    width:           56,
    height:          56,
    borderRadius:    14,
    backgroundColor: Colors.p500,
    alignItems:      'center',
    justifyContent:  'center',
  },
  logoLetter: { color: Colors.white, fontSize: 26, fontWeight: FontWeight.bold },
  logoName:   { color: Colors.white, fontSize: FontSize.xl, fontWeight: FontWeight.bold },
  tagline: {
    color:     Colors.n400,
    fontSize:  FontSize.base,
    textAlign: 'center',
    lineHeight:22,
  },

  // Hero
  heroArea: { alignItems: 'center', gap: Spacing.lg },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.p800,
    paddingHorizontal: Spacing.lg,
    paddingVertical:   Spacing.xs,
    borderRadius:    20,
  },
  heroBadgeText: {
    color:      Colors.p300,
    fontSize:   FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  heroText: {
    color:      Colors.n300,
    fontSize:   FontSize.md,
    textAlign:  'center',
    lineHeight: 26,
  },

  // Actions
  actions:     { gap: Spacing.md },
  primaryBtn:  { width: '100%' },
  secondaryBtn:{ width: '100%' },
  patientHint: {
    color:     Colors.n500,
    fontSize:  FontSize.xs,
    textAlign: 'center',
    lineHeight:18,
    marginTop: Spacing.xs,
  },
})