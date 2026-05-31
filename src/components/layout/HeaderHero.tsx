import React from 'react'
import { View, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors, Spacing, Radius } from '../../theme'
import { Text, Avatar } from '../primitives'

interface HeaderHeroProps {
  greeting: string        // "Good evening, jer"
  subtitle?: string       // "Under care of hh"
  avatarInitials: string  // "j"
  avatarStatus?: 'active' | 'pending' | 'inactive' | 'urgent' | 'none'
  onAvatarPress?: () => void
}

export const HeaderHero: React.FC<HeaderHeroProps> = ({
  greeting,
  subtitle,
  avatarInitials,
  avatarStatus = 'active',
  onAvatarPress,
}) => {
  const insets = useSafeAreaInsets()

  return (
    <View style={[styles.container, { paddingTop: insets.top + Spacing.md }]}>
      <View style={styles.row}>
        <View style={styles.textBlock}>
          <Text variant="screenTitle" color="inverse">{greeting}</Text>
          {subtitle && (
            <Text variant="caption" color="inverse" style={styles.subtitle}>
              {subtitle}
            </Text>
          )}
        </View>
        <Avatar
          initials={avatarInitials}
          size="md"
          background="brand"
          statusDot={avatarStatus === 'none' ? undefined : avatarStatus}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.n900,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    borderBottomLeftRadius: Radius.xxl, // 24px per standard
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
