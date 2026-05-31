import React from 'react'
import { View, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { Colors, Spacing, Radius } from '../../theme'
import { Text, IconButton } from '../primitives'

interface HeaderBackProps {
  title: string
  subtitle?: string
  /**
   * Optional override for back behavior. Defaults to router.back().
   */
  onBack?: () => void
  /**
   * Optional right slot
   */
  rightElement?: React.ReactNode
}

export const HeaderBack: React.FC<HeaderBackProps> = ({ title, subtitle, onBack, rightElement }) => {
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
        {rightElement}
      </View>
      <View style={styles.titleBlock}>
        <Text variant="screenTitle" color="inverse">{title}</Text>
        {subtitle && (
          <Text variant="caption" color="inverse" style={styles.subtitle}>
            {subtitle}
          </Text>
        )}
      </View>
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
    marginBottom: Spacing.sm,
  },
  titleBlock: {
    // Title sits below the back row
  },
  subtitle: {
    opacity: 0.6,
    marginTop: 2,
  },
})
