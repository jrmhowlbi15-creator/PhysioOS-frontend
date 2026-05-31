# Prompt 02 — Typography and Text component

**Prerequisite:** Prompt 01 completed. The `src/theme` module exists with all tokens.

---

## Goal

Set up the custom hand-drawn font for all platforms (iOS, Android, web) and create a single `<Text>` primitive that all screens use instead of React Native's raw `<Text>`. This guarantees typography consistency.

---

## Context for the agent

The app uses a custom hand-drawn / handwritten font. The user will provide font files in OTF or TTF format with at least two weights (regular/400 and medium/500). The font name is `PhysioFont`.

If font files are not yet provided when this prompt runs, the agent must:
1. Set up the font loading infrastructure as specified below
2. Use the system font as a temporary fallback (the visual will look wrong but the structure is correct)
3. Add a `// TODO: Add PhysioFont-Regular.otf and PhysioFont-Medium.otf to assets/fonts/` comment in the relevant files
4. Surface this as a blocker the user must resolve

---

## Step 1: Font asset setup

Create the directory `assets/fonts/` at the project root if it doesn't exist.

Expected font files (when provided):
- `assets/fonts/PhysioFont-Regular.otf`
- `assets/fonts/PhysioFont-Medium.otf`

**For Expo projects:** add to `app.json` or `app.config.js` under `expo.plugins`:
```json
[
  "expo-font",
  {
    "fonts": [
      "./assets/fonts/PhysioFont-Regular.otf",
      "./assets/fonts/PhysioFont-Medium.otf"
    ]
  }
]
```

**For bare React Native projects:**
- Add fonts via `react-native.config.js` with `assets: ['./assets/fonts/']`
- Run `npx react-native-asset` to link them
- For iOS, add font names to `ios/{ProjectName}/Info.plist` under `UIAppFonts`

**For React Native Web:** add a `@font-face` rule to the web entry point (`index.web.tsx` or equivalent):
```ts
const style = document.createElement('style');
style.textContent = `
  @font-face {
    font-family: 'PhysioFont';
    src: url('/assets/fonts/PhysioFont-Regular.otf') format('opentype');
    font-weight: 400;
  }
  @font-face {
    font-family: 'PhysioFont';
    src: url('/assets/fonts/PhysioFont-Medium.otf') format('opentype');
    font-weight: 500;
  }
`;
document.head.appendChild(style);
```

The agent should detect which project type is in use (check for `app.json` with `expo` key, or for `react-native.config.js`) and apply the right setup. If the project type is ambiguous, ask before proceeding.

---

## Step 2: Font loading hook

Create `src/hooks/useFontsLoaded.ts`:

```ts
import { useFonts } from 'expo-font';
// If this is a bare RN project, replace expo-font with a no-op that returns [true, null]

export function useFontsLoaded() {
  const [loaded, error] = useFonts({
    'PhysioFont-Regular': require('../../assets/fonts/PhysioFont-Regular.otf'),
    'PhysioFont-Medium': require('../../assets/fonts/PhysioFont-Medium.otf'),
  });

  return { loaded, error };
}
```

If files don't exist yet, the require statements will fail at build time. To avoid this, gate the require with a try/catch or use a flag (`__DEV__`-style) until fonts are added.

---

## Step 3: The Text primitive

Create `src/components/primitives/Text.tsx`:

```tsx
import React from 'react';
import { Text as RNText, TextProps as RNTextProps, StyleSheet, Platform } from 'react-native';
import { colors, fontSize, fontWeight, letterSpacing, type FontSizeToken } from '@/theme';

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
  | 'label';       // 10px medium uppercase tracked

type Color = 'primary' | 'secondary' | 'tertiary' | 'inverse' | 'success' | 'warning' | 'danger' | 'info' | 'brand';

interface TextProps extends RNTextProps {
  variant?: Variant;
  color?: Color;
  uppercase?: boolean;
  align?: 'left' | 'center' | 'right';
  children: React.ReactNode;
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
};

const colorMap: Record<Color, string> = {
  primary:   colors.gray900,
  secondary: colors.gray700,
  tertiary:  colors.gray600,
  inverse:   colors.white,
  success:   colors.success700,
  warning:   colors.warning700,
  danger:    colors.danger700,
  info:      colors.info700,
  brand:     colors.brandGreen700,
};

const fontFamilyForWeight = (weight: '400' | '500'): string => {
  if (weight === '500') return 'PhysioFont-Medium';
  return 'PhysioFont-Regular';
};

export const Text: React.FC<TextProps> = ({
  variant = 'body',
  color = 'primary',
  uppercase = false,
  align,
  style,
  children,
  ...rest
}) => {
  const v = variantStyles[variant];
  const computedStyle = {
    fontFamily: fontFamilyForWeight(v.weight),
    fontSize: v.size,
    lineHeight: v.lineHeight,
    letterSpacing: uppercase || variant === 'label' ? letterSpacing.label : v.tracking,
    color: colorMap[color],
    textAlign: align,
    textTransform: (uppercase || variant === 'label' ? 'uppercase' : undefined) as 'uppercase' | undefined,
  };

  return (
    <RNText style={[computedStyle, style]} {...rest}>
      {children}
    </RNText>
  );
};
```

---

## Step 4: Splash gate

Modify the app entry point (`App.tsx` or `index.tsx`) to wait for fonts to load before rendering the app:

```tsx
import { useFontsLoaded } from '@/hooks/useFontsLoaded';
import { ActivityIndicator, View } from 'react-native';

export default function App() {
  const { loaded } = useFontsLoaded();

  if (!loaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  return <RootNavigator />;
}
```

Use the navy splash background color (`colors.navy900`) for the loading view background to match the brand entry experience.

---

## Acceptance criteria

- [ ] Font asset directory exists
- [ ] Font loading is configured for iOS, Android, and web
- [ ] `useFontsLoaded` hook works
- [ ] `<Text>` component exists with all 11 variants and 9 color options
- [ ] App splash gate prevents rendering before fonts load
- [ ] No raw `<Text>` from `react-native` is used in any other component going forward (lint rule or convention)
- [ ] If font files are missing, a clear blocker is surfaced; the app does not crash, it falls back to system font with a warning

---

## What NOT to do

- Do not use platform-specific font files (`PhysioFont-Regular.ios.otf` etc.) — one set of files works for all platforms
- Do not introduce font weights other than 400 and 500
- Do not add italics; the design system does not use them
- Do not allow consumers to override `fontFamily` directly in style props; they must use the variant system

---

## Verification

```bash
# From a screen file:
import { Text } from '@/components/primitives/Text';

<Text variant="screenTitle">Hello</Text>
<Text variant="label" color="secondary">SECTION</Text>
<Text variant="helper" color="brand">Click here</Text>
```

All three should render with correct font, size, weight, and color.
