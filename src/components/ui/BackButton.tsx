import React from 'react'
import { Pressable, StyleSheet, Platform, ViewStyle } from 'react-native'
import { router } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { Colors, Radius, Shadow } from '../../theme'

interface Props {
  /** Custom onPress handler. Defaults to router.back() if not provided. */
  onPress?: () => void
  /** Override the arrow color. Defaults to Colors.p500. */
  color?: string
  /** Size of the button. Default 40. */
  size?: number
  /** Additional style overrides for positioning. */
  style?: ViewStyle
  /** Optional accessibility label. */
  accessibilityLabel?: string
}

/**
 * Unified back button used across all screens with a "back" affordance.
 *
 * Design matches the Objective Assessment screen:
 * - Circular outline with a thin border
 * - ArrowLeft lucide icon at brand color
 * - Subtle pressed state
 *
 * Use this instead of inline "← Back" text or ad-hoc TouchableOpacity
 * arrows. Drop in:
 *
 *   <BackButton />              // uses router.back()
 *   <BackButton onPress={...} /> // custom handler
 */
export function BackButton({
  onPress,
  color = Colors.p500,
  size = 40,
  style,
  accessibilityLabel = 'Go back',
}: Props) {
  const handlePress = () => {
    if (onPress) {
      onPress()
    } else {
      router.back()
    }
  }

  return (
    <Pressable
      onPress={handlePress}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.btn,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
        pressed && styles.btnPressed,
        style,
      ]}
    >
      <ArrowLeft size={size * 0.45} color={color} strokeWidth={2} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: Colors.n200 ?? '#E5E7EB',
    ...Shadow.sm,
    // Cursor pointer on web
    ...(Platform.OS === 'web' ? { cursor: 'pointer' as any } : {}),
  },
  btnPressed: {
    backgroundColor: Colors.n50 ?? '#F9FAFB',
    opacity: 0.85,
  },
})
