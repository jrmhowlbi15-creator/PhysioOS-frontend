import React from 'react'
import { View, StyleSheet, ViewStyle } from 'react-native'
import { Colors } from '../../theme'

export interface DividerProps {
  orientation?: 'horizontal' | 'vertical'
  inset?: number
  style?: ViewStyle
}

export const Divider: React.FC<DividerProps> = ({
  orientation = 'horizontal',
  inset = 0,
  style,
}) => {
  if (orientation === 'horizontal') {
    return (
      <View
        style={[
          styles.horizontal,
          { marginLeft: inset },
          style,
        ]}
      />
    )
  }

  return (
    <View
      style={[
        styles.vertical,
        { marginTop: inset },
        style,
      ]}
    />
  )
}

const styles = StyleSheet.create({
  horizontal: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.n200,
    width: '100%',
  },
  vertical: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: Colors.n200,
    height: '100%',
  },
})
