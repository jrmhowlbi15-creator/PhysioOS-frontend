import React from 'react'
import { View, StyleSheet, ViewStyle } from 'react-native'
import { Colors, Radius } from '../../theme'

export interface IconWrapperProps {
  icon: React.ComponentType<{ size: number; color: string }>
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  size?: number
  style?: ViewStyle
}

export const IconWrapper: React.FC<IconWrapperProps> = ({
  icon: Icon,
  variant = 'neutral',
  size = 32,
  style,
}) => {
  const getColors = () => {
    switch (variant) {
      case 'success':
        return { bg: Colors.successBg, icon: Colors.success }
      case 'warning':
        return { bg: Colors.warningBg, icon: Colors.warning }
      case 'danger':
        return { bg: Colors.dangerBg, icon: Colors.danger }
      case 'info':
        return { bg: Colors.infoBg, icon: Colors.info }
      case 'neutral':
        return { bg: Colors.n100, icon: Colors.n700 }
    }
  }

  const colors = getColors()
  const iconSize = size * 0.5

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          backgroundColor: colors.bg,
        },
        style,
      ]}
    >
      <Icon size={iconSize} color={colors.icon} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radius.md, // 8px
  },
})
