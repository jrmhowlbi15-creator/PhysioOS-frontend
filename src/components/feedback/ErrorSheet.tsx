import React from 'react'
import { View, StyleSheet, Pressable } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { AlertCircle, LucideIcon } from 'lucide-react-native'
import { Colors, Spacing, Radius } from '../../theme'
import { Text, Button } from '../primitives'
import { useBottomSheet } from './BottomSheetProvider'

export interface ErrorSheetAction {
  label: string
  description?: string
  icon: LucideIcon
  onPress: () => void
}

export interface ErrorSheetProps {
  title: string
  message: string
  /**
   * Optional pasted content to show (truncated) so user can see what was wrong.
   */
  pastedContent?: string
  /**
   * Up to 3 recovery actions.
   */
  actions?: ErrorSheetAction[]
  cancelLabel?: string
  icon?: LucideIcon
}

export const ErrorSheet: React.FC<ErrorSheetProps> = ({
  title,
  message,
  pastedContent,
  actions = [],
  cancelLabel = 'Cancel',
  icon: Icon = AlertCircle,
}) => {
  const insets = useSafeAreaInsets()
  const { hideSheet } = useBottomSheet()

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom + Spacing.lg, Spacing.xxxl) }]}>
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          <Icon size={24} color={Colors.danger} strokeWidth={2} />
        </View>
        <Text variant="screenTitle" align="center" style={{ marginTop: Spacing.md }}>{title}</Text>
        <Text variant="bodySmall" color="secondary" align="center" style={{ marginTop: 4 }}>
          {message}
        </Text>
      </View>

      {pastedContent && (
        <View style={styles.pastedBlock}>
          <Text variant="micro" color="secondary" style={{ opacity: 0.8 }}>YOU PASTED</Text>
          <Text variant="bodySmall" color="secondary" numberOfLines={1} style={{ marginTop: 4 }}>
            {pastedContent}
          </Text>
        </View>
      )}

      {actions.length > 0 && (
        <View style={styles.actionsList}>
          {actions.slice(0, 3).map((action, i) => {
            const ActionIcon = action.icon
            return (
              <Pressable
                key={i}
                onPress={() => { hideSheet(); action.onPress() }}
                style={({ pressed }) => [
                  styles.actionRow,
                  pressed && { backgroundColor: Colors.n50 },
                ]}
                accessibilityRole="button"
                accessibilityLabel={action.label}
              >
                <View style={styles.actionIcon}>
                  <ActionIcon size={18} color={Colors.p700} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyMedium">{action.label}</Text>
                  {action.description && (
                    <Text variant="micro" color="secondary" style={{ marginTop: 2 }}>{action.description}</Text>
                  )}
                </View>
              </Pressable>
            )
          })}
        </View>
      )}

      <Button
        label={cancelLabel}
        variant="ghost"
        onPress={hideSheet}
        fullWidth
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
    marginBottom: Spacing.lg,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pastedBlock: {
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
  },
  actionsList: {
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    borderWidth: 0.5,
    borderColor: Colors.n200,
  },
  actionIcon: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm + 2,
    backgroundColor: Colors.p50,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
