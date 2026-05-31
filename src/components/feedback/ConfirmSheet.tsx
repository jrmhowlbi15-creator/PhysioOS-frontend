import React from 'react'
import { View, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors, Spacing } from '../../theme'
import { Text, Button } from '../primitives'
import { useBottomSheet } from './BottomSheetProvider'

export interface ConfirmSheetProps {
  title: string
  message: string
  confirmLabel: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void
}

export const ConfirmSheet: React.FC<ConfirmSheetProps> = ({
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
}) => {
  const insets = useSafeAreaInsets()
  const { hideSheet } = useBottomSheet()

  const handleConfirm = () => {
    hideSheet()
    onConfirm()
  }

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom + Spacing.lg, Spacing.xxxl) }]}>
      <View style={styles.header}>
        <Text variant="screenTitle" align="center">{title}</Text>
        <Text variant="bodyMedium" color="secondary" align="center" style={{ marginTop: Spacing.md }}>
          {message}
        </Text>
      </View>

      <View style={styles.actions}>
        <Button
          label={confirmLabel}
          variant={destructive ? 'destructive' : 'primary'}
          onPress={handleConfirm}
          fullWidth
        />
        <Button
          label={cancelLabel}
          variant="ghost"
          onPress={hideSheet}
          fullWidth
        />
      </View>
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
    paddingHorizontal: Spacing.md,
  },
  actions: {
    gap: Spacing.sm,
  },
})
