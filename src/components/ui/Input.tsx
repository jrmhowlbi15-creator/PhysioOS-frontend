import React, { useState } from 'react'
import {
  View, TextInput, Text, TouchableOpacity, StyleSheet, TextInputProps,
} from 'react-native'
import { Colors, Radius, FontSize, Spacing } from '../../theme'

interface InputProps extends TextInputProps {
  label?:    string
  error?:    string
  hint?:     string
  secure?:   boolean
  leftIcon?: React.ReactNode
}

export function Input({
  label, error, hint, secure, leftIcon, style,
  // FIX: destructure so they can be merged with internal handlers
  onFocus, onBlur,
  ...props
}: InputProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [focused,      setFocused]      = useState(false)

  return (
    <View style={styles.wrapper}>
      {label && (
        <Text style={styles.label}>{label}</Text>
      )}
      <View style={[
        styles.container,
        focused && styles.focused,
        error   && styles.errored,
      ]}>
        {leftIcon && (
          <View style={styles.leftIcon}>{leftIcon}</View>
        )}
        <TextInput
          {...props}
          secureTextEntry={secure && !showPassword}
          // FIX: call both internal handler and any passed-in handler
          onFocus={(e) => { setFocused(true);  onFocus?.(e); }}
          onBlur={(e)  => { setFocused(false); onBlur?.(e);  }}
          style={[styles.input, leftIcon ? styles.inputWithIcon: null, style]}
          placeholderTextColor={Colors.n400}
        />
        {secure && (
          <TouchableOpacity
            onPress={() => setShowPassword(v => !v)}
            style={styles.rightIcon}
          >
            <Text style={styles.showHide}>
              {showPassword ? 'Hide' : 'Show'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
      {hint  && !error && <Text style={styles.hint}>{hint}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper:   { marginBottom: Spacing.md },
  label: {
    fontSize:      FontSize.xs,
    fontWeight:    '700',
    color:         Colors.n600,
    textTransform: 'uppercase',
    letterSpacing:  0.6,
    marginBottom:   Spacing.xs,
  },
  container: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: Colors.white,
    borderWidth:     1.5,
    borderColor:     Colors.n300,
    borderRadius:    Radius.md,
    minHeight:       48,
  },
  focused:  { borderColor: Colors.p500 },
  errored:  { borderColor: Colors.danger },
  input: {
    flex:              1,
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.sm,
    fontSize:          FontSize.base,
    color:             Colors.n900,
  },
  inputWithIcon: { paddingLeft: Spacing.xs },
  leftIcon:  { paddingLeft:  Spacing.md },
  rightIcon: { paddingRight: Spacing.md },
  showHide:  { fontSize: FontSize.sm, color: Colors.p500, fontWeight: '600' },
  error:     { fontSize: FontSize.sm, color: Colors.danger, marginTop: Spacing.xs },
  hint:      { fontSize: FontSize.sm, color: Colors.n500,  marginTop: Spacing.xs },
})