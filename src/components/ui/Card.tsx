import React from 'react'
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native'
import { Colors, Radius, Shadow, Spacing } from '../../theme'

interface CardProps {
  children:  React.ReactNode
  style?:    StyleProp<ViewStyle>
  elevated?: boolean
  padded?:   boolean
}

export function Card({ children, style, elevated, padded = true }: CardProps) {
  return (
    <View style={[
      styles.card,
      padded   && styles.padded,
      elevated && Shadow.md,
      style,
    ]}>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius:    Radius.lg,
    borderWidth:     1,
    borderColor:     Colors.n200,
    ...Shadow.sm,
  },
  padded: {
    padding: Spacing.xl,
  },
})