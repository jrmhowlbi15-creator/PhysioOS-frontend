import React from 'react'
import { Pressable, StyleSheet, ViewStyle } from 'react-native'
import { Check } from 'lucide-react-native'
import { Colors, Spacing, Radius } from '../../theme'
import { Text } from './Text'
import { useHaptics } from '../../hooks/useHaptics'

export interface ChipProps {
  label: string
  selected?: boolean
  onPress: () => void
  leadingIcon?: React.ComponentType<{ size: number; color: string }>
  disabled?: boolean
  testID?: string
  style?: ViewStyle
}

export const Chip: React.FC<ChipProps> = ({
  label,
  selected = false,
  onPress,
  leadingIcon: LeadingIcon,
  disabled = false,
  testID,
  style,
}) => {
  const { trigger } = useHaptics()

  const handlePress = () => {
    if (disabled) return
    trigger('light')
    onPress()
  }

  const backgroundColor = selected ? Colors.p50 : Colors.white
  const borderColor = selected ? Colors.p500 : Colors.n200
  const textColor = selected ? Colors.p700 : Colors.n700

  // Always show Check if selected, otherwise show leadingIcon if provided
  const IconToRender = selected ? Check : LeadingIcon

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: pressed && !disabled ? (selected ? Colors.p100 : Colors.n50) : backgroundColor },
        { borderColor },
        disabled && { opacity: 0.5 },
        style,
      ]}
    >
      {IconToRender && (
        <IconToRender size={13} color={textColor} />
      )}
      <Text variant="bodyMedium" style={{ color: textColor }}>
        {label}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderWidth: 0.5,
    borderRadius: Radius.xl, // 20px
    alignSelf: 'flex-start',
  },
})
