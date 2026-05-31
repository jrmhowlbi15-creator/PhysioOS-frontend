import React from 'react'
import { Pressable, ActivityIndicator, StyleSheet, ViewStyle } from 'react-native'
import { Colors, Spacing, Radius } from '../../theme'
import { Text } from './Text'
import { useHaptics } from '../../hooks/useHaptics'

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive'
type Size = 'sm' | 'md' | 'lg'

export interface ButtonProps {
  label: string
  onPress: () => void
  variant?: Variant
  size?: Size
  leftIcon?: React.ComponentType<{ size: number; color: string }>
  rightIcon?: React.ComponentType<{ size: number; color: string }>
  loading?: boolean
  disabled?: boolean
  fullWidth?: boolean
  haptic?: 'light' | 'medium' | 'success' | 'warning' | 'none'
  accessibilityLabel?: string
  testID?: string
  style?: ViewStyle
}

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  loading = false,
  disabled = false,
  fullWidth = false,
  haptic,
  accessibilityLabel,
  testID,
  style,
}) => {
  const { trigger } = useHaptics()

  const handlePress = () => {
    if (loading || disabled) return
    trigger(haptic ?? (variant === 'ghost' ? 'none' : 'light'))
    onPress()
  }

  const getVariantStyle = (pressed: boolean) => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: disabled ? Colors.n400 : pressed ? Colors.p700 : Colors.p500,
          borderColor: 'transparent',
        }
      case 'secondary':
        return {
          backgroundColor: pressed ? Colors.n50 : Colors.white,
          borderColor: Colors.n200,
          borderWidth: 0.5,
        }
      case 'ghost':
        return {
          backgroundColor: pressed ? Colors.p50 : 'transparent',
          borderColor: 'transparent',
        }
      case 'destructive':
        return {
          backgroundColor: pressed ? Colors.dangerBg : Colors.white,
          borderColor: Colors.danger + '80', // 50% opacity
          borderWidth: 0.5,
        }
    }
  }

  const getLabelColor = () => {
    if (disabled && variant === 'primary') return Colors.white
    if (disabled) return Colors.n400
    switch (variant) {
      case 'primary': return Colors.white
      case 'secondary': return Colors.n900
      case 'ghost': return Colors.p700
      case 'destructive': return Colors.danger
    }
  }

  const getSizeStyle = () => {
    switch (size) {
      case 'sm':
        return { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10 }
      case 'md':
        return { paddingVertical: 13, paddingHorizontal: 16, borderRadius: Radius.lg }
      case 'lg':
        return { paddingVertical: 16, paddingHorizontal: 20, borderRadius: Radius.lg }
    }
  }

  const getTextVariant = () => {
    switch (size) {
      case 'sm': return 'bodySmall'
      case 'md': return 'bodyMedium' // Using bodyMedium for bold/500 weight 14px
      case 'lg': return 'bodyLarge'
    }
  }

  const labelColor = getLabelColor()
  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 24 : 20

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        getVariantStyle(pressed),
        getSizeStyle(),
        fullWidth && styles.fullWidth,
        (disabled || loading) && variant !== 'primary' && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={labelColor} size="small" />
      ) : (
        <>
          {LeftIcon && <LeftIcon size={iconSize} color={labelColor} />}
          <Text variant={getTextVariant()} style={{ color: labelColor }}>
            {label}
          </Text>
          {RightIcon && <RightIcon size={iconSize} color={labelColor} />}
        </>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    minHeight: 44, // Enforce 44pt touch target
  },
  fullWidth: {
    width: '100%',
  },
})
