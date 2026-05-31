import React from 'react'
import { View, StyleSheet, ViewStyle } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors } from '../../theme'

interface ScreenContainerProps {
  children: React.ReactNode
  /**
   * 'navy' — top of screen is navy (use for screens with HeaderHero/Title/Back/Step)
   * 'light' — top of screen is light gray (use for screens without a navy header, like NotAuthorized)
   */
  topBackground?: 'navy' | 'light'
  /**
   * 'light' — page content area background (gray50, default)
   * 'white' — pure white background (used for some forms)
   */
  contentBackground?: 'light' | 'white'
  /**
   * Whether to apply bottom safe area padding to the root.
   * Default false because screens with the ClinicalDock tab bar handle their own
   * bottom safe area inside the dock. Set true for full-screen modals or screens
   * without a tab bar.
   */
  applyBottomInset?: boolean
  style?: ViewStyle
}

export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  topBackground = 'navy',
  contentBackground = 'light',
  applyBottomInset = false,
  style,
}) => {
  const insets = useSafeAreaInsets()

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: topBackground === 'navy' ? Colors.n900 : Colors.n50,
          paddingBottom: applyBottomInset ? insets.bottom : 0,
        },
        style,
      ]}
    >
      <StatusBar
        style={topBackground === 'navy' ? 'light' : 'dark'}
        backgroundColor="transparent"
        translucent
      />
      <View
        style={[
          styles.content,
          { backgroundColor: contentBackground === 'white' ? Colors.white : Colors.n50 },
        ]}
      >
        {children}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
})
