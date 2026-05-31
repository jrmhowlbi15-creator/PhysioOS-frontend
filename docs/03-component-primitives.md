# Prompt 03 — Component primitives

**Prerequisite:** Prompts 01 and 02 completed. Theme tokens and the `<Text>` component exist.

---

## Goal

Build the reusable UI primitives that every screen depends on. These primitives encode the brand identity, are role-agnostic, and must be consumed by every screen-level component built in later prompts. **No screen should hand-roll a button, card, input, or any other primitive listed here.**

---

## Components to build

Create each in `src/components/primitives/` as a separate file. After all are built, add `src/components/primitives/index.ts` that re-exports them all.

1. `Button.tsx`
2. `IconButton.tsx`
3. `Card.tsx`
4. `Input.tsx`
5. `TextArea.tsx`
6. `Chip.tsx`
7. `Checkbox.tsx`
8. `Avatar.tsx`
9. `Badge.tsx`
10. `Divider.tsx`
11. `StatusDot.tsx`
12. `IconWrapper.tsx`

Plus haptics utility:
13. `src/hooks/useHaptics.ts`

---

## 1. Button

```tsx
// src/components/primitives/Button.tsx
import React from 'react';
import { Pressable, ActivityIndicator, View, StyleSheet, ViewStyle } from 'react-native';
import { colors, spacing, radius } from '@/theme';
import { Text } from './Text';
import { useHaptics } from '@/hooks/useHaptics';
import { Icon } from 'lucide-react-native';

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  leftIcon?: React.ComponentType<{ size: number; color: string }>;
  rightIcon?: React.ComponentType<{ size: number; color: string }>;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  haptic?: 'light' | 'medium' | 'success' | 'warning' | 'none';
  accessibilityLabel?: string;
  testID?: string;
}
```

**Variant styles:**

- **primary**: `backgroundColor: brandGreen500`, label `colors.white`, no border. Pressed state: `brandGreen700`. Disabled state: `gray400` background.
- **secondary**: `backgroundColor: colors.white`, border `0.5px gray200`, label `gray900`. Pressed: `gray50` background.
- **ghost**: transparent background, no border, label `brandGreen700`. Pressed: `brandGreen50` background.
- **destructive**: `backgroundColor: colors.white`, border `0.5px danger700` at 50% opacity, label `danger700`. Pressed: `danger50`.

**Size styles:**
- `sm`: padding `8px 12px`, fontSize `13`, radius `radius.md` (10px)
- `md`: padding `13px 16px`, fontSize `14`, radius `radius.lg` (14px) — default
- `lg`: padding `16px 20px`, fontSize `16`, radius `radius.lg` (14px)

**Behavior:**
- Disabled state has 50% opacity and ignores presses
- Loading state shows `ActivityIndicator` instead of label, ignores presses
- Haptics fire on press (default `'light'` for primary/secondary, `'none'` for ghost). Use `useHaptics()` hook.
- Touch target minimum 44pt height — if computed padding+text doesn't reach 44, add invisible padding to hit it
- Includes `accessibilityRole="button"` and uses `accessibilityLabel` (falls back to `label` prop)

**Implementation note:** Use `Pressable` with the `style` callback to apply pressed states. Do NOT use `TouchableOpacity` (it's deprecated in favor of Pressable for new components).

---

## 2. IconButton

For icon-only buttons (e.g., back arrow in headers, close X in modals).

```tsx
interface IconButtonProps {
  icon: React.ComponentType<{ size: number; color: string }>;
  onPress: () => void;
  size?: 'sm' | 'md' | 'lg'; // 32 / 40 / 44 touch target
  variant?: 'plain' | 'filled' | 'inverse'; // inverse for use on navy backgrounds
  accessibilityLabel: string; // REQUIRED, no default
  haptic?: 'light' | 'none';
  testID?: string;
}
```

- `plain`: no background, icon color `gray700` (or `colors.white` if variant inverse)
- `filled`: light gray background (`gray50`), rounded square
- `inverse`: white icon on navy/dark — used inside header components

Touch target is always at least 44x44pt regardless of visual size; pad invisibly.

`accessibilityLabel` is required (not optional) because there's no visible text to convey purpose.

---

## 3. Card

```tsx
// src/components/primitives/Card.tsx
interface CardProps {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'outlined' | 'clinical';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: ViewStyle;
}
```

- `default`: white bg, 0.5px gray200 border, radius `radius.lg`
- `elevated`: white bg, no border, `shadows.sm`, radius `radius.lg`
- `outlined`: transparent bg, 0.5px gray200 border, radius `radius.lg`
- `clinical`: white bg, 0.5px gray200 border, **3px brandGreen500 left border**, radius `radius.lg`. This is the "patient file tab" treatment used throughout the app.

Padding map: `none: 0`, `sm: spacing.md (12)`, `md: spacing.lg (16)` (default), `lg: spacing.xl (20)`.

If `onPress` is provided, the card becomes pressable with a subtle pressed state (background `gray50`).

---

## 4. Input

```tsx
// src/components/primitives/Input.tsx
interface InputProps {
  label?: string;
  required?: boolean;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  helper?: string;
  leftIcon?: React.ComponentType<{ size: number; color: string }>;
  rightElement?: React.ReactNode;
  disabled?: boolean;
  type?: 'text' | 'email' | 'phone' | 'numeric' | 'password';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  testID?: string;
}
```

**Visual structure:**
- Label above the field: `<Text variant="label" color="secondary">FULL NAME <Text color="brand">*</Text></Text>` (only show asterisk if `required`)
- Field: white bg, 0.5px `gray200` border, `radius.md`, padding `11px 12px`, fontSize 13, color `gray900`
- Focused state: border becomes `brandGreen500`
- Error state: border becomes `danger700`, helper text replaced with error in `danger700`
- Disabled state: bg `gray50`, color `gray400`, border `gray200`
- Helper text below: `<Text variant="helper" color="tertiary">`
- Error text below: `<Text variant="helper" color="danger">` with `accessibilityLiveRegion="polite"`
- Left icon (if provided) goes inside the field, 16px size, color `gray600`
- Right element (if provided) is a slot for chevron, clear button, etc.

**Type → keyboard mapping:**
- `text`: default
- `email`: `keyboardType="email-address"`, `autoCapitalize="none"`
- `phone`: `keyboardType="phone-pad"`
- `numeric`: `keyboardType="numeric"`
- `password`: `secureTextEntry`, `autoCapitalize="none"`

---

## 5. TextArea

Same API as Input but multiline. Min height 80px, expandable up to 200px. `textAlignVertical: 'top'`. `numberOfLines={3}` minimum.

---

## 6. Chip

For multi-select tag pickers (specialisations, etc.) and filter chips.

```tsx
interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  leadingIcon?: React.ComponentType<{ size: number; color: string }>;
  disabled?: boolean;
  testID?: string;
}
```

- Unselected: white bg, 0.5px `gray200` border, label `gray700`, radius `radius.xl` (20px), padding `9px 12px`
- Selected: `brandGreen50` bg, 0.5px `brandGreen500` border, label `brandGreen700`, **always shows a leading check icon** (Lucide `Check`, 13px) regardless of `leadingIcon` prop
- Press fires light haptic
- Disabled: 50% opacity, no press handling

---

## 7. Checkbox

```tsx
interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  size?: 'sm' | 'md'; // 18 / 22
  accessibilityLabel?: string;
}
```

**Visual:**
- Square (radius `radius.sm` = 6px), size `md` is 22x22, `sm` is 18x18
- Unchecked: white bg, 1.5px `gray400` border
- Checked: `brandGreen500` bg, no border, white check icon (Lucide `Check`)
- Touch target wraps both checkbox and label (whole row pressable)
- Light haptic on toggle

If `label` provided, render to the right with `<Text variant="bodyMedium">label</Text>` and optional `description` below in `<Text variant="helper" color="secondary">`.

`accessibilityRole="checkbox"`, `accessibilityState={{ checked }}`.

---

## 8. Avatar

```tsx
interface AvatarProps {
  initials?: string;
  imageUri?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; // 24 / 32 / 40 / 44 / 56
  background?: 'brand' | 'navy' | 'auto';
  statusDot?: 'active' | 'pending' | 'inactive' | 'urgent' | 'none';
  accessibilityLabel?: string;
}
```

- Circle, fully rounded (radius `full`)
- If `imageUri` provided, render image; else render `initials` (uppercase, max 2 chars) on background
- `background='brand'`: `brandGreen500` bg, white initials
- `background='navy'`: `navy900` bg, white initials
- `background='auto'`: hash the initials to pick from a defined palette (deterministic per user)
- Status dot rendered as small circle at bottom-right with 2px white border:
  - `active`: `#97C459` (light green)
  - `pending`: `#FAC775` (amber)
  - `inactive`: `gray400`
  - `urgent`: `danger700`

---

## 9. Badge

For inline pill labels like "Confirmed", "2 selected", "Needs review".

```tsx
interface BadgeProps {
  label: string;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  size?: 'sm' | 'md';
  leadingDot?: boolean;
}
```

- Background: `{variant}50`, label color: `{variant}700`
- Neutral: `gray100` bg, `gray700` label
- `sm`: padding `3px 8px`, fontSize 10
- `md`: padding `4px 10px`, fontSize 11
- Radius `radius.sm`
- If `leadingDot`, render a 5x5 dot in the matching `{variant}700` color

---

## 10. Divider

```tsx
interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  inset?: number; // left inset, default 0
}
```

- Horizontal: 0.5px line, color `gray200`, full width minus inset
- Vertical: 0.5px line, color `gray200`, parent must constrain height

---

## 11. StatusDot

A standalone pulse dot for status indicators (recording active, exercise in progress).

```tsx
interface StatusDotProps {
  variant: 'active' | 'pending' | 'inactive' | 'urgent';
  pulsing?: boolean;
  size?: number; // default 8
}
```

If `pulsing`, animate a soft scale + opacity pulse using `react-native-reanimated`. The animation runs in a 1.4s loop; the inner dot stays at 100%, an outer ring scales from 1.0 to 1.8 with opacity from 0.4 to 0.

---

## 12. IconWrapper

A small utility that wraps a Lucide icon in a colored rounded square (used in More screen settings rows, Quick Actions cards).

```tsx
interface IconWrapperProps {
  icon: React.ComponentType<{ size: number; color: string }>;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  size?: number; // box size, default 32
}
```

- Background `{variant}50`, icon color `{variant}700`
- Rounded with `radius.md` (8px)
- Icon is centered, sized at 50% of box (16px for default 32px box)

---

## 13. useHaptics hook

```ts
// src/hooks/useHaptics.ts
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

type HapticType = 'light' | 'medium' | 'heavy' | 'selection' | 'success' | 'warning' | 'error';

export function useHaptics() {
  const trigger = (type: HapticType) => {
    if (Platform.OS === 'web') return;

    switch (type) {
      case 'light':
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case 'medium':
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      case 'heavy':
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        break;
      case 'selection':
        Haptics.selectionAsync();
        break;
      case 'success':
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case 'warning':
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
      case 'error':
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        break;
    }
  };

  return { trigger };
}
```

If the project does not use Expo, swap `expo-haptics` for `react-native-haptic-feedback` and map the types accordingly.

---

## Acceptance criteria

- [ ] All 12 component files created at the correct paths
- [ ] All exported as named exports
- [ ] `src/components/primitives/index.ts` re-exports everything
- [ ] No component uses raw RN `<Text>`; they all use the `<Text>` from Prompt 02
- [ ] No component hardcodes colors, spacings, or radii — all values come from `@/theme`
- [ ] All interactive components include `accessibilityRole`, `accessibilityLabel`, and (where applicable) `accessibilityState`
- [ ] All interactive components include haptic feedback by default (configurable via prop)
- [ ] All press states use `Pressable`, not `TouchableOpacity`
- [ ] Touch targets meet 44x44pt minimum
- [ ] TypeScript compiles with no errors

---

## What NOT to do

- Do not add a "loading skeleton" component yet — defer that to a later prompt
- Do not add modals/dialogs in this prompt — those are in Prompt 09 (BottomSheet system)
- Do not add navigation-aware components (TabBar, Header) in this prompt — those are in Prompts 05–06
- Do not add data-display components (Table, Chart) — not needed yet
- Do not over-engineer with HOCs, render-props, or context. Keep components simple.

---

## Verification

A test screen that imports each primitive and renders one instance of each must compile and run without warnings:

```tsx
import {
  Button, IconButton, Card, Input, TextArea,
  Chip, Checkbox, Avatar, Badge, Divider,
  StatusDot, IconWrapper
} from '@/components/primitives';
```
