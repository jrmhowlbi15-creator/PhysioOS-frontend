import React from 'react'
import { Text as RNText, TextProps as RNTextProps, Platform } from 'react-native'
import { Colors } from '../../theme'

type Variant =
  | 'hero'         // 22px medium
  | 'screenTitle'  // 18px medium
  | 'sectionTitle' // 17px medium
  | 'bodyLarge'    // 16px regular
  | 'body'         // 14px regular
  | 'bodyMedium'   // 14px medium
  | 'bodySmall'    // 13px regular
  | 'caption'      // 12px regular
  | 'helper'       // 11px regular
  | 'micro'        // 10px regular
  | 'label'        // 10px medium uppercase tracked

type Color = 'primary' | 'secondary' | 'tertiary' | 'inverse' | 'success' | 'warning' | 'danger' | 'info' | 'brand'

export interface TextProps extends RNTextProps {
  variant?: Variant
  color?: Color
  uppercase?: boolean
  align?: 'left' | 'center' | 'right'
  children: React.ReactNode
}

const variantStyles: Record<Variant, { size: number; weight: '400' | '500'; tracking: number; lineHeight: number }> = {
  hero:         { size: 22, weight: '500', tracking: 0,    lineHeight: 28 },
  screenTitle:  { size: 18, weight: '500', tracking: 0,    lineHeight: 24 },
  sectionTitle: { size: 17, weight: '500', tracking: 0,    lineHeight: 22 },
  bodyLarge:    { size: 16, weight: '400', tracking: 0,    lineHeight: 24 },
  body:         { size: 14, weight: '400', tracking: 0,    lineHeight: 20 },
  bodyMedium:   { size: 14, weight: '500', tracking: 0,    lineHeight: 20 },
  bodySmall:    { size: 13, weight: '400', tracking: 0,    lineHeight: 18 },
  caption:      { size: 12, weight: '400', tracking: 0,    lineHeight: 16 },
  helper:       { size: 11, weight: '400', tracking: 0,    lineHeight: 15 },
  micro:        { size: 10, weight: '400', tracking: 0,    lineHeight: 14 },
  label:        { size: 10, weight: '500', tracking: 0.8,  lineHeight: 14 },
}

const colorMap: Record<Color, string> = {
  primary:   Colors.n900,
  secondary: Colors.n700,
  tertiary:  Colors.n600,
  inverse:   Colors.white,
  success:   Colors.success,
  warning:   Colors.warning,
  danger:    Colors.danger,
  info:      Colors.info,
  brand:     Colors.p700,
}

const fontFamilyForWeight = (weight: '400' | '500'): string | undefined => {
  if (weight === '500') return 'DMSans_500Medium'
  return 'DMSans_400Regular'
}

export const Text: React.FC<TextProps> = ({
  variant = 'body',
  color = 'primary',
  uppercase = false,
  align,
  style,
  children,
  ...rest
}) => {
  const v = variantStyles[variant]
  const computedStyle = {
    fontFamily: fontFamilyForWeight(v.weight),
    fontSize: v.size,
    lineHeight: v.lineHeight,
    letterSpacing: uppercase || variant === 'label' ? 0.8 : v.tracking,
    color: colorMap[color],
    textAlign: align,
    textTransform: (uppercase || variant === 'label' ? 'uppercase' : undefined) as 'uppercase' | undefined,
  }

  return (
    <RNText style={[computedStyle, style]} {...rest}>
      {children}
    </RNText>
  )
}
