import React from 'react'
import {
  TouchableOpacity, Text, ActivityIndicator,
  StyleSheet, ViewStyle, TextStyle,
} from 'react-native'
import { Colors, Radius, FontSize, FontWeight, Spacing } from '../../theme'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size    = 'sm' | 'md' | 'lg'

interface ButtonProps {
  label:     string
  onPress:   () => void
  variant?:  Variant
  size?:     Size
  loading?:  boolean
  disabled?: boolean
  style?:    ViewStyle
  icon?:     React.ReactNode
}

export function Button({
  label, onPress, variant = 'primary',
  size = 'md', loading, disabled, style, icon
}: ButtonProps) {
  const isDisabled = disabled || loading

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
      style={[
        styles.base,
        styles[variant],
        styles[`size_${size}`],
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading
        ? <ActivityIndicator color={variant === 'primary' ? Colors.white : Colors.p500} size="small" />
        : <>
            {icon}
            <Text style={[styles.label, styles[`label_${variant}`], styles[`labelSize_${size}`]]}>
              {label}
            </Text>
          </>
      }
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  base: {
    borderRadius:    Radius.md,
    alignItems:      'center',
    justifyContent:  'center',
    flexDirection:   'row',
    gap:             Spacing.sm,
  },

  // Variants
  primary: {
    backgroundColor: Colors.p500,
  },
  secondary: {
    backgroundColor: Colors.white,
    borderWidth:     1.5,
    borderColor:     Colors.p500,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  danger: {
    backgroundColor: Colors.danger,
  },

  // Sizes
  size_sm: { paddingVertical: Spacing.xs,  paddingHorizontal: Spacing.md, minHeight: 36 },
  size_md: { paddingVertical: Spacing.sm,  paddingHorizontal: Spacing.xl, minHeight: 48 },
  size_lg: { paddingVertical: Spacing.md,  paddingHorizontal: Spacing.xxl,minHeight: 56 },

  disabled: { opacity: 0.5 },

  // Labels
  label: { fontWeight: FontWeight.semibold },
  label_primary:   { color: Colors.white },
  label_secondary: { color: Colors.p500 },
  label_ghost:     { color: Colors.p500 },
  label_danger:    { color: Colors.white },

  labelSize_sm: { fontSize: FontSize.sm },
  labelSize_md: { fontSize: FontSize.base },
  labelSize_lg: { fontSize: FontSize.md },
})