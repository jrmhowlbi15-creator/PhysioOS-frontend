import React from 'react'
import { Pressable, View, StyleSheet, ViewStyle } from 'react-native'
import { Check } from 'lucide-react-native'
import { Colors, Spacing, Radius } from '../../theme'
import { Text } from './Text'
import { useHaptics } from '../../hooks/useHaptics'

export interface CheckboxProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
  description?: string
  disabled?: boolean
  size?: 'sm' | 'md' // sm: 18, md: 22
  accessibilityLabel?: string
  testID?: string
  style?: ViewStyle
}

export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  size = 'md',
  accessibilityLabel,
  testID,
  style,
}) => {
  const { trigger } = useHaptics()

  const handlePress = () => {
    if (disabled) return
    trigger('light')
    onChange(!checked)
  }

  const boxSize = size === 'sm' ? 18 : 22
  const iconSize = size === 'sm' ? 12 : 14

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={accessibilityLabel || label}
      testID={testID}
      style={[styles.container, disabled && { opacity: 0.5 }, style]}
    >
      <View
        style={[
          styles.box,
          { width: boxSize, height: boxSize },
          checked ? styles.boxChecked : styles.boxUnchecked,
        ]}
      >
        {checked && <Check size={iconSize} color={Colors.white} />}
      </View>

      {label && (
        <View style={styles.textContainer}>
          <Text variant="bodyMedium">{label}</Text>
          {description && (
            <Text variant="helper" color="secondary" style={styles.description}>
              {description}
            </Text>
          )}
        </View>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: 44, // Touch target
    paddingVertical: Spacing.sm,
  },
  box: {
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2, // optical alignment with first line of text
  },
  boxUnchecked: {
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: Colors.n400,
  },
  boxChecked: {
    backgroundColor: Colors.p500,
    borderWidth: 0,
  },
  textContainer: {
    marginLeft: Spacing.md,
    flex: 1,
  },
  description: {
    marginTop: 2,
  },
})
