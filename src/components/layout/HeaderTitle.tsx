import React from 'react'
import { View, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors, Spacing, Radius } from '../../theme'
import { Text } from '../primitives'

interface HeaderTitleProps {
  title: string
  subtitle?: string
  /**
   * Optional right slot for icons (e.g., search, filter)
   */
  rightElement?: React.ReactNode
}

export const HeaderTitle: React.FC<HeaderTitleProps> = ({ title, subtitle, rightElement }) => {
  const insets = useSafeAreaInsets()

  return (
    <View style={[styles.container, { paddingTop: insets.top + Spacing.md }]}>
      <View style={styles.row}>
        <View style={styles.textBlock}>
          <Text variant="screenTitle" color="inverse">{title}</Text>
          {subtitle && (
            <Text variant="caption" color="inverse" style={styles.subtitle}>
              {subtitle}
            </Text>
          )}
        </View>
        {rightElement && <View>{rightElement}</View>}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.n900,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    borderBottomLeftRadius: Radius.xxl,
    borderBottomRightRadius: Radius.xxl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  textBlock: {
    flex: 1,
  },
  subtitle: {
    opacity: 0.6,
    marginTop: 2,
  },
})
