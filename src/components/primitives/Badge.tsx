import React from 'react'
import { View, StyleSheet, ViewStyle } from 'react-native'
import { Colors, Radius } from '../../theme'
import { Text } from './Text'

export interface BadgeProps {
  label: string
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  size?: 'sm' | 'md'
  leadingDot?: boolean
  style?: ViewStyle
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'neutral',
  size = 'md',
  leadingDot = false,
  style,
}) => {
  const getColors = () => {
    switch (variant) {
      case 'success':
        return { bg: Colors.successBg, text: Colors.success }
      case 'warning':
        return { bg: Colors.warningBg, text: Colors.warning }
      case 'danger':
        return { bg: Colors.dangerBg, text: Colors.danger }
      case 'info':
        return { bg: Colors.infoBg, text: Colors.info }
      case 'neutral':
        return { bg: Colors.n100, text: Colors.n700 }
    }
  }

  const getSizeStyles = () => {
    if (size === 'sm') {
      return { paddingVertical: 3, paddingHorizontal: 8 }
    }
    // md
    return { paddingVertical: 4, paddingHorizontal: 10 }
  }

  const colors = getColors()

  return (
    <View style={[styles.container, getSizeStyles(), { backgroundColor: colors.bg }, style]}>
      {leadingDot && (
        <View style={[styles.dot, { backgroundColor: colors.text }]} />
      )}
      <Text
        variant={size === 'sm' ? 'micro' : 'helper'}
        style={[styles.text, { color: colors.text }]}
        uppercase={false} // Override uppercase if helper/micro had it
      >
        {label}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: Radius.sm,
    gap: 4,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  text: {
    // Make sure badges align nicely
    lineHeight: 14,
  },
})
