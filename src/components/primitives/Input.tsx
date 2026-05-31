import React, { useState } from 'react'
import { View, TextInput, StyleSheet, ViewStyle, Platform } from 'react-native'
import { Colors, Spacing, Radius } from '../../theme'
import { Text } from './Text'

export interface InputProps {
  label?: string
  required?: boolean
  placeholder?: string
  value: string
  onChangeText: (text: string) => void
  error?: string
  helper?: string
  leftIcon?: React.ComponentType<{ size: number; color: string }>
  rightElement?: React.ReactNode
  disabled?: boolean
  type?: 'text' | 'email' | 'phone' | 'numeric' | 'password'
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'
  testID?: string
  style?: ViewStyle
}

export const Input: React.FC<InputProps> = ({
  label,
  required,
  placeholder,
  value,
  onChangeText,
  error,
  helper,
  leftIcon: LeftIcon,
  rightElement,
  disabled,
  type = 'text',
  autoCapitalize,
  testID,
  style,
}) => {
  const [isFocused, setIsFocused] = useState(false)

  const getKeyboardProps = () => {
    switch (type) {
      case 'email':
        return { keyboardType: 'email-address' as const, autoCapitalize: 'none' as const }
      case 'phone':
        return { keyboardType: 'phone-pad' as const }
      case 'numeric':
        return { keyboardType: 'numeric' as const }
      case 'password':
        return { secureTextEntry: true, autoCapitalize: 'none' as const }
      default:
        return { autoCapitalize: autoCapitalize || 'sentences' as const }
    }
  }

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

      <View style={[
        styles.inputContainer,
        { borderColor, backgroundColor }
      ]}>
        {LeftIcon && (
          <View style={styles.leftIcon}>
            <LeftIcon size={16} color={Colors.n600} />
          </View>
        )}

        <TextInput
          style={[
            styles.input,
            { color: textColor },
            LeftIcon ? { paddingLeft: 8 } : undefined,
            rightElement ? { paddingRight: 8 } : undefined,
          ]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colors.n400}
          editable={!disabled}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          testID={testID}
          {...getKeyboardProps()}
        />

        {rightElement && (
          <View style={styles.rightElement}>
            {rightElement}
          </View>
        )}
      </View>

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
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 0.5,
    borderRadius: Radius.md,
    minHeight: 44, // Touch target
  },
  leftIcon: {
    paddingLeft: Spacing.md,
  },
  rightElement: {
    paddingRight: Spacing.md,
  },
  input: {
    flex: 1,
    paddingVertical: Platform.OS === 'ios' ? 11 : 8,
    paddingHorizontal: Spacing.md,
    fontSize: 13,
    fontFamily: 'DMSans_400Regular',
  },
  bottomText: {
    marginTop: Spacing.xs,
  },
})
