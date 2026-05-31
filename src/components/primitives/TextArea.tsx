import React, { useState } from 'react'
import { View, TextInput, StyleSheet, ViewStyle, Platform } from 'react-native'
import { Colors, Spacing, Radius } from '../../theme'
import { Text } from './Text'

export interface TextAreaProps {
  label?: string
  required?: boolean
  placeholder?: string
  value: string
  onChangeText: (text: string) => void
  error?: string
  helper?: string
  disabled?: boolean
  testID?: string
  style?: ViewStyle
}

export const TextArea: React.FC<TextAreaProps> = ({
  label,
  required,
  placeholder,
  value,
  onChangeText,
  error,
  helper,
  disabled,
  testID,
  style,
}) => {
  const [isFocused, setIsFocused] = useState(false)

  const borderColor = error ? Colors.danger : isFocused ? Colors.p500 : Colors.n200
  const backgroundColor = disabled ? Colors.n50 : Colors.white
  const textColor = disabled ? Colors.n400 : Colors.n900

  return (
    <View style={[styles.container, style]}>
      {label && (
        <Text variant="label" color="secondary" style={styles.label}>
          {label} {required && <Text color="brand">*</Text>}
        </Text>
      )}

      <TextInput
        style={[
          styles.input,
          { borderColor, backgroundColor, color: textColor }
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.n400}
        editable={!disabled}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        testID={testID}
        multiline
        numberOfLines={3}
        textAlignVertical="top"
      />

      {error ? (
        <Text variant="helper" color="danger" accessibilityLiveRegion="polite" style={styles.bottomText}>
          {error}
        </Text>
      ) : helper ? (
        <Text variant="helper" color="tertiary" style={styles.bottomText}>
          {helper}
        </Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    marginBottom: Spacing.sm,
  },
  input: {
    borderWidth: 0.5,
    borderRadius: Radius.md,
    minHeight: 80,
    maxHeight: 200,
    paddingVertical: Platform.OS === 'ios' ? 11 : 8,
    paddingHorizontal: Spacing.md,
    fontSize: 13,
    fontFamily: 'DMSans_400Regular',
  },
  bottomText: {
    marginTop: Spacing.xs,
  },
})
