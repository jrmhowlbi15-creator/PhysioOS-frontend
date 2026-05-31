import React from 'react'
import { Pressable, View, ViewStyle, StyleSheet } from 'react-native'
import { Colors, Spacing, Radius, Shadow } from '../../theme'

export interface CardProps {
  children: React.ReactNode
  variant?: 'default' | 'elevated' | 'outlined' | 'clinical'
  padding?: 'none' | 'sm' | 'md' | 'lg'
  onPress?: () => void
  accessibilityLabel?: string
  style?: ViewStyle
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  padding = 'md',
  onPress,
  accessibilityLabel,
  style,
}) => {
  const getPadding = () => {
    switch (padding) {
      case 'none': return 0
      case 'sm': return Spacing.md // 12
      case 'md': return Spacing.lg // 16
      case 'lg': return Spacing.xl // 20
    }
  }

  const getVariantStyle = () => {
    switch (variant) {
      case 'default':
        return {
          backgroundColor: Colors.white,
          borderColor: Colors.n200,
          borderWidth: 0.5,
        }
      case 'elevated':
        return {
          backgroundColor: Colors.white,
          borderWidth: 0,
          ...Shadow.sm,
        }
      case 'outlined':
        return {
          backgroundColor: 'transparent',
          borderColor: Colors.n200,
          borderWidth: 0.5,
        }
      case 'clinical':
        return {
          backgroundColor: Colors.white,
          borderColor: Colors.n200,
          borderWidth: 0.5,
          borderLeftWidth: 3,
          borderLeftColor: Colors.p500,
        }
    }
  }

  const content = (
    <View style={[
      styles.base,
      getVariantStyle(),
      { padding: getPadding() },
      style
    ]}>
      {children}
    </View>
  )

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [
          pressed && { opacity: 0.8 },
          variant === 'default' && pressed && { backgroundColor: Colors.n50 }
        ]}
      >
        {content}
      </Pressable>
    )
  }

  return content
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.lg,
  },
})
