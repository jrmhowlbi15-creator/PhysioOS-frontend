import React from 'react'
import { View, StyleSheet, Pressable } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LucideIcon } from 'lucide-react-native'
import { Colors, Spacing, Radius } from '../../theme'
import { Text, Button } from '../primitives'
import { useBottomSheet } from './BottomSheetProvider'

export interface ActionSheetAction {
  label: string
  description?: string
  icon: LucideIcon
  destructive?: boolean
  onPress: () => void
}

export interface ActionSheetProps {
  title?: string
  subtitle?: string
  actions: ActionSheetAction[]
  cancelLabel?: string
}

export const ActionSheet: React.FC<ActionSheetProps> = ({
  title,
  subtitle,
  actions,
  cancelLabel = 'Cancel',
}) => {
  const insets = useSafeAreaInsets()
  const { hideSheet } = useBottomSheet()

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom + Spacing.lg, Spacing.xxxl) }]}>
      {(title || subtitle) && (
        <View style={styles.header}>
          {title && <Text variant="screenTitle" align="center">{title}</Text>}
          {subtitle && (
            <Text variant="bodySmall" color="secondary" align="center" style={{ marginTop: 4 }}>
              {subtitle}
            </Text>
          )}
        </View>
      )}

      <View style={styles.actionsList}>
        {actions.map((action, i) => {
          const ActionIcon = action.icon
          const color = action.destructive ? Colors.danger : Colors.n900
          const iconColor = action.destructive ? Colors.danger : Colors.n600

          return (
            <Pressable
              key={i}
              onPress={() => { hideSheet(); action.onPress() }}
              style={({ pressed }) => [
                styles.actionRow,
                pressed && { backgroundColor: action.destructive ? Colors.dangerBg : Colors.n50 },
              ]}
              accessibilityRole="button"
              accessibilityLabel={action.label}
            >
              <View style={styles.actionIcon}>
                <ActionIcon size={20} color={iconColor} strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodyMedium" style={{ color }}>{action.label}</Text>
                {action.description && (
                  <Text variant="micro" color="secondary" style={{ marginTop: 2 }}>{action.description}</Text>
                )}
              </View>
            </Pressable>
          )
        })}
      </View>

      <Button
        label={cancelLabel}
        variant="ghost"
        onPress={hideSheet}
        fullWidth
        style={{ marginTop: Spacing.sm }}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  actionsList: {
    gap: Spacing.sm,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
  },
  actionIcon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
