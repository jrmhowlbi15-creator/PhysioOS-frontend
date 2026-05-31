export const Colors = {
  // Primary — Clinical Teal
  p50:  '#EDF8F3',
  p100: '#D4EFE3',
  p200: '#A8DFC5',
  p300: '#6ECBA3',
  p400: '#3DB88A',
  p500: '#1D9E75',  // Primary brand colour
  p600: '#1A8069',
  p700: '#166A58',
  p800: '#0F5446',
  p900: '#0A3D35',

  // Neutral — Slate
  n50:  '#F8FAFC',
  n100: '#F1F5F9',
  n200: '#E2E8F0',
  n300: '#CBD5E1',
  n400: '#94A3B8',
  n500: '#64748B',
  n600: '#475569',
  n700: '#334155',
  n800: '#1E293B',
  n900: '#0F172A',

  // Semantic
  success:       '#16A34A',
  successBg:     '#F0FDF4',
  warning:       '#D97706',
  warningBg:     '#FFFBEB',
  danger:        '#DC2626',
  dangerBg:      '#FEF2F2',
  info:          '#2563EB',
  infoBg:        '#EFF6FF',

  white:        '#FFFFFF',
  background:   '#F8FAFC',
}

export const Spacing = {
  xs:  4,
  sm:  8,
  md:  12,
  lg:  16,
  xl:  20,
  xxl: 24,
  xxxl:32,
}

export const Radius = {
  sm:   4,
  md:   8,
  lg:   12,
  xl:   16,
  xxl:  24,
  full: 9999,
}

export const FontSize = {
  xs:   11,
  sm:   12,
  base: 14,
  md:   15,
  lg:   17,
  xl:   20,
  xxl:  24,
  xxxl: 28,
}

export const FontWeight = {
  regular:   '400' as const,
  medium:    '500' as const,
  semibold:  '600' as const,
  bold:      '700' as const,
}

export const Shadow = {
  sm: {
    shadowColor:   '#0F172A',
    shadowOffset:  { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius:  2,
    elevation:     2,
  },
  md: {
    shadowColor:   '#0F172A',
    shadowOffset:  { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius:  6,
    elevation:     4,
  },
}