# Prompt 01 — Design tokens

**Prerequisite:** Read `00-MASTER-SPEC.md` first. This prompt assumes you understand the brand identity, color system, spacing scale, and file structure.

---

## Goal

Create a single source of truth for all design tokens (colors, spacing, radii, shadows, typography sizes) as TypeScript constants. Every component built later must import from this module — no hardcoded colors, no magic numbers.

---

## Files to create

### 1. `src/theme/tokens.ts`

Export the following named constants. Use exactly these values; they are taken from the master spec.

```ts
export const colors = {
  // Brand greens
  brandGreen50: '#E1F5EE',
  brandGreen100: '#9FE1CB',
  brandGreen500: '#1D9E75',
  brandGreen700: '#0F6E56',
  brandGreen900: '#04342C',

  // Surface
  navy900: '#0E1F2C',
  navy800: '#1A2D3D',
  gray50: '#F5F7F8',
  gray100: '#F1EFE8',
  gray200: '#D3D1C7',
  gray400: '#B4B2A9',
  gray600: '#888780',
  gray700: '#5F5E5A',
  gray900: '#0E1F2C',

  // Semantic
  success50: '#E1F5EE',
  success700: '#0F6E56',
  warning50: '#FAEEDA',
  warning700: '#854F0B',
  warning900: '#633806',
  danger50: '#FCEBEB',
  danger700: '#A32D2D',
  info50: '#E6F1FB',
  info700: '#185FA5',
  info900: '#0C447C',

  // Functional aliases
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
} as const;

export const spacing = {
  xs: 4,    // spacing-1
  sm: 8,    // spacing-2
  md: 12,   // spacing-3
  lg: 16,   // spacing-4
  xl: 20,   // spacing-5
  xxl: 24,  // spacing-6
  xxxl: 28, // spacing-7
  xxxxl: 32,// spacing-8
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  xxl: 24,
  full: 9999,
} as const;

export const fontSize = {
  hero: 22,
  screenTitle: 18,
  sectionTitle: 17,
  bodyLarge: 16,
  body: 14,
  bodySmall: 13,
  caption: 12,
  helper: 11,
  micro: 10,
} as const;

export const fontWeight = {
  regular: '400',
  medium: '500',
} as const;

export const letterSpacing = {
  normal: 0,
  label: 0.8,  // for uppercase tracked labels
  button: 0.3,
} as const;

export const shadows = {
  // Soft shadow used for floating elements (bottom sheet, lifted cards)
  sm: {
    shadowColor: colors.navy900,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1, // Android
  },
  md: {
    shadowColor: colors.navy900,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: colors.navy900,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
} as const;

// Status bar configuration per surface
export const statusBarStyle = {
  onNavy: 'light-content' as const,
  onLight: 'dark-content' as const,
};
```

### 2. `src/theme/types.ts`

Export TypeScript types derived from the tokens so consumers get autocomplete:

```ts
import { colors, spacing, radius, fontSize, fontWeight } from './tokens';

export type ColorToken = keyof typeof colors;
export type SpacingToken = keyof typeof spacing;
export type RadiusToken = keyof typeof radius;
export type FontSizeToken = keyof typeof fontSize;
export type FontWeightToken = keyof typeof fontWeight;
```

### 3. `src/theme/index.ts`

Re-export everything for clean imports:

```ts
export * from './tokens';
export * from './types';
```

---

## Acceptance criteria

- [ ] Files exist at the paths above
- [ ] All constants use `as const` for literal type inference
- [ ] No values differ from the master spec
- [ ] Other modules can import like `import { colors, spacing } from '@/theme'`
- [ ] TypeScript compiles without errors
- [ ] Running `tsc --noEmit` produces no errors related to these files

---

## What NOT to do

- Do not add a `darkMode` variant. The app does not have dark mode in v1; adding it now would require designing every screen against dark surfaces, which has not been done.
- Do not add additional colors not specified above. If a screen later needs a new color, surface it as a discussion before adding.
- Do not export tokens as a default object. Named exports only.
- Do not introduce semantic aliases like `colors.primary` or `colors.background`. Keep tokens raw; semantic mapping happens at the component level so future theme changes are explicit.

---

## Verification

After completion, run:

```bash
npx tsc --noEmit src/theme/index.ts
```

This must produce no errors.
