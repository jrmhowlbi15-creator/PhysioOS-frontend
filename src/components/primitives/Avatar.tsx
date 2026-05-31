import React from 'react'
import { View, Image, StyleSheet, ViewStyle } from 'react-native'
import { Colors, Radius } from '../../theme'
import { Text } from './Text'

export interface AvatarProps {
  initials?: string
  imageUri?: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  background?: 'brand' | 'navy' | 'auto'
  statusDot?: 'active' | 'pending' | 'inactive' | 'urgent' | 'none'
  accessibilityLabel?: string
  style?: ViewStyle
}

const AUTO_COLORS = [
  '#4F46E5', // Indigo
  '#059669', // Emerald
  '#D97706', // Amber
  '#DC2626', // Red
  '#7C3AED', // Violet
  '#DB2777', // Pink
]

const hashStringToColor = (str: string) => {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash)
  }
  return AUTO_COLORS[Math.abs(hash) % AUTO_COLORS.length]
}

export const Avatar: React.FC<AvatarProps> = ({
  initials = '',
  imageUri,
  size = 'md',
  background = 'auto',
  statusDot = 'none',
  accessibilityLabel,
  style,
}) => {
  const getBoxSize = () => {
    switch (size) {
      case 'xs': return 24
      case 'sm': return 32
      case 'md': return 40
      case 'lg': return 44
      case 'xl': return 56
    }
  }

  const getTextVariant = () => {
    switch (size) {
      case 'xs': return 'micro'
      case 'sm': return 'caption'
      case 'md': return 'bodyMedium'
      case 'lg': return 'bodyLarge'
      case 'xl': return 'screenTitle'
    }
  }

  const getBackgroundColor = () => {
    if (background === 'brand') return Colors.p500
    if (background === 'navy') return Colors.n900
    if (background === 'auto' && initials) return hashStringToColor(initials)
    return Colors.n200
  }

  const getStatusColor = () => {
    switch (statusDot) {
      case 'active': return '#97C459'
      case 'pending': return '#FAC775'
      case 'inactive': return Colors.n400
      case 'urgent': return Colors.danger
      default: return 'transparent'
    }
  }

  const boxSize = getBoxSize()
  const displayInitials = initials.substring(0, 2).toUpperCase()
  const hasStatusDot = statusDot !== 'none'
  const dotSize = Math.max(10, boxSize * 0.25) // dot scales with avatar

  return (
    <View 
      style={[
        styles.container,
        { width: boxSize, height: boxSize, borderRadius: boxSize / 2 },
        style
      ]}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || initials}
    >
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={{ width: boxSize, height: boxSize, borderRadius: boxSize / 2 }}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View style={[
          styles.initialsContainer,
          { backgroundColor: getBackgroundColor(), borderRadius: boxSize / 2 }
        ]}>
          <Text variant={getTextVariant()} color="inverse">
            {displayInitials}
          </Text>
        </View>
      )}

      {hasStatusDot && (
        <View
          style={[
            styles.statusDot,
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
              backgroundColor: getStatusColor(),
            }
          ]}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialsContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    borderWidth: 2,
    borderColor: Colors.white,
    zIndex: 1,
  },
})
