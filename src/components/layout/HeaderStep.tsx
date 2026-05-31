import React from 'react'
import { View, StyleSheet, Pressable } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { Colors, Spacing, Radius } from '../../theme'
import { Text, IconButton } from '../primitives'

interface HeaderStepProps {
  title: string
  subtitle?: string
  currentStep: number       // 1-indexed
  totalSteps: number
  onBack?: () => void
  /**
   * Optional "Save for later" action. If provided, renders a text link in the top right.
   */
  onSaveForLater?: () => void
}

export const HeaderStep: React.FC<HeaderStepProps> = ({
  title,
  subtitle,
  currentStep,
  totalSteps,
  onBack,
  onSaveForLater,
}) => {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  
  const handleBack = onBack ?? (() => {
    if (router.canGoBack()) {
      router.back()
    }
  })

  return (
    <View style={[styles.container, { paddingTop: insets.top + Spacing.sm }]}>
      <View style={styles.topRow}>
        <IconButton
          icon={ArrowLeft}
          onPress={handleBack}
          variant="inverse"
          size="sm"
          accessibilityLabel="Go back"
        />
        <View style={styles.topRight}>
          <Text variant="helper" color="inverse" style={{ opacity: 0.7 }}>
            Step {currentStep} of {totalSteps}
          </Text>
          {onSaveForLater && (
            <>
              <Text variant="helper" color="inverse" style={{ opacity: 0.4 }}>·</Text>
              <Pressable onPress={onSaveForLater} accessibilityRole="button" accessibilityLabel="Save for later">
                <Text variant="helper" style={{ color: '#97C459' }}>Save for later</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
      <View style={styles.progressRow}>
        {Array.from({ length: totalSteps }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.segment,
              i < currentStep ? styles.segmentActive : styles.segmentInactive,
            ]}
          />
        ))}
      </View>
      <Text variant="sectionTitle" color="inverse">{title}</Text>
      {subtitle && (
        <Text variant="helper" color="inverse" style={styles.subtitle}>{subtitle}</Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.n900,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    borderBottomLeftRadius: Radius.xxl,
    borderBottomRightRadius: Radius.xxl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: Spacing.md,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  segmentActive: {
    backgroundColor: Colors.p500, // Using brand token
  },
  segmentInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  subtitle: {
    opacity: 0.6,
    marginTop: 3,
  },
})
