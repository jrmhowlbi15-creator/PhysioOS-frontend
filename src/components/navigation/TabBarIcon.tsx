import React from 'react'
import { View, StyleSheet } from 'react-native'
import { Colors } from '../../theme'
import { Text } from '../primitives'

interface TabBarIconProps {
  icon: React.ComponentType<{ size: number; color: string; strokeWidth?: number }>
  color: string
  /**
   * Notification badge: a number shows the count, true shows a dot, false/undefined shows nothing.
   */
  badge?: number | true
  badgeColor?: 'danger' | 'warning'
}

export const TabBarIcon: React.FC<TabBarIconProps> = ({ icon: Icon, color, badge, badgeColor = 'danger' }) => {
  const showCount = typeof badge === 'number' && badge > 0
  const showDot = badge === true
  const badgeBg = badgeColor === 'danger' ? Colors.danger : '#FAC775'

  return (
    <View style={styles.container}>
      <Icon size={20} color={color} strokeWidth={2} />
      {(showCount || showDot) && (
        <View style={[styles.badge, { backgroundColor: badgeBg }, showDot && styles.badgeDot]}>
          {showCount && (
            <Text variant="micro" style={styles.badgeText} accessibilityLabel={`${badge} notifications`}>
              {badge > 99 ? '99+' : String(badge)}
            </Text>
          )}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 14,
    height: 14,
    paddingHorizontal: 4,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDot: {
    minWidth: 8,
    height: 8,
    top: -2,
    right: -2,
    borderRadius: 4,
    paddingHorizontal: 0,
  },
  badgeText: {
    color: Colors.white,
    fontSize: 9,
    fontWeight: '500',
    lineHeight: 11,
  },
})
