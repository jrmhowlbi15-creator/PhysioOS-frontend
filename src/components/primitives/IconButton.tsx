import React from 'react'
import { Pressable, StyleSheet, ViewStyle } from 'react-native'
import { Colors } from '../../theme'
import { useHaptics } from '../../hooks/useHaptics'

export interface IconButtonProps {
  icon: React.ComponentType<{ size: number; color: string }>
  onPress: () => void
  size?: 'sm' | 'md' | 'lg'
  variant?: 'plain' | 'filled' | 'inverse'
  accessibilityLabel: string
  haptic?: 'light' | 'none'
  testID?: string
  style?: ViewStyle
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon: Icon,
  onPress,
  size = 'md',
  variant = 'plain',
  accessibilityLabel,
  haptic = 'light',
  testID,
  style,
}) => {
  const { trigger } = useHaptics()

  const handlePress = () => {
    trigger(haptic)
    onPress()
  }

  const getIconSize = () => {
    switch (size) {
      case 'sm': return 16
      case 'md': return 20
      case 'lg': return 24
    }
  }

  const getVisualBoxSize = () => {
    switch (size) {
      case 'sm': return 32
      case 'md': return 40
      case 'lg': return 44
    }
  }

  const getColors = (pressed: boolean) => {
    switch (variant) {
      case 'plain':
        return {
          bg: pressed ? Colors.n50 : 'transparent',
          icon: Colors.n700,
        }
      case 'filled':
        return {
          bg: pressed ? Colors.n100 : Colors.n50,
          icon: Colors.n900,
        }
      case 'inverse':
        return {
          bg: pressed ? 'rgba(255,255,255,0.1)' : 'transparent',
          icon: Colors.white,
        }
    }
  }

  const boxSize = getVisualBoxSize()

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={({ pressed }) => {
        const colors = getColors(pressed)
        return [
          styles.base,
          {
            width: Math.max(44, boxSize), // Enforce minimum 44pt touch target
            height: Math.max(44, boxSize),
            justifyContent: 'center',
            alignItems: 'center',
          },
          style,
        ]
      }}
    >
      {({ pressed }) => {
        const colors = getColors(pressed)
        return (
          <Pressable 
             disabled // Inner pressable just for visual box
             style={{
               width: boxSize,
               height: boxSize,
               borderRadius: variant === 'filled' ? 8 : boxSize / 2,
               backgroundColor: colors.bg,
               justifyContent: 'center',
               alignItems: 'center',
             }}
          >
            <Icon size={getIconSize()} color={colors.icon} />
          </Pressable>
        )
      }}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    // base styles handled dynamically
  },
})
