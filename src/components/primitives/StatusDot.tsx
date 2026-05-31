import React, { useEffect } from 'react'
import { View, StyleSheet, ViewStyle } from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated'
import { Colors } from '../../theme'

export interface StatusDotProps {
  variant: 'active' | 'pending' | 'inactive' | 'urgent'
  pulsing?: boolean
  size?: number
  style?: ViewStyle
}

export const StatusDot: React.FC<StatusDotProps> = ({
  variant,
  pulsing = false,
  size = 8,
  style,
}) => {
  const getVariantColor = () => {
    switch (variant) {
      case 'active': return '#97C459' // Light green from prompt
      case 'pending': return '#FAC775' // Amber from prompt
      case 'inactive': return Colors.n400
      case 'urgent': return Colors.danger
    }
  }

  const color = getVariantColor()

  // Animation values
  const scale = useSharedValue(1)
  const opacity = useSharedValue(0.4)

  useEffect(() => {
    if (pulsing) {
      // 1.4s loop: scale from 1.0 to 1.8, opacity from 0.4 to 0
      scale.value = withRepeat(
        withTiming(1.8, { duration: 1400, easing: Easing.out(Easing.ease) }),
        -1, // infinite
        false // no reverse, restart from beginning
      )
      opacity.value = withRepeat(
        withTiming(0, { duration: 1400, easing: Easing.out(Easing.ease) }),
        -1,
        false
      )
    } else {
      scale.value = 1
      opacity.value = 0
    }
  }, [pulsing, scale, opacity])

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }))

  return (
    <View style={[styles.container, { width: size, height: size }, style]}>
      {pulsing && (
        <Animated.View
          style={[
            styles.pulseRing,
            {
              backgroundColor: color,
              width: size,
              height: size,
              borderRadius: size / 2,
            },
            animatedStyle,
          ]}
        />
      )}
      <View
        style={[
          styles.innerDot,
          {
            backgroundColor: color,
            width: size,
            height: size,
            borderRadius: size / 2,
          },
        ]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  innerDot: {
    position: 'absolute',
  },
  pulseRing: {
    position: 'absolute',
  },
})
