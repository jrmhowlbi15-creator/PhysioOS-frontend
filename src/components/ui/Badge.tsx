import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { Colors, Radius, FontSize, Spacing } from '../../theme'

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary'

interface BadgeProps {
  label:    string
  variant?: BadgeVariant
}

export function Badge({ label, variant = 'neutral' }: BadgeProps) {
  return (
    <View style={[styles.base, styles[variant]]}>
      <Text style={[styles.label, styles[`label_${variant}`]]}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: Spacing.sm,
    paddingVertical:   3,
    borderRadius:      Radius.full,
    alignSelf:         'flex-start',
  },
  success: { backgroundColor: Colors.successBg },
  warning: { backgroundColor: Colors.warningBg },
  danger:  { backgroundColor: Colors.dangerBg  },
  info:    { backgroundColor: Colors.infoBg    },
  neutral: { backgroundColor: Colors.n100      },
  primary: { backgroundColor: Colors.p50       },

  label: { fontSize: FontSize.xs, fontWeight: '700' },
  label_success: { color: '#14532d'       },
  label_warning: { color: '#78350f'       },
  label_danger:  { color: '#991b1b'       },
  label_info:    { color: '#1e3a5f'       },
  label_neutral: { color: Colors.n700     },
  label_primary: { color: Colors.p800     },
})