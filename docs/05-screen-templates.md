# Prompt 05 — Screen header templates

**Prerequisite:** Prompts 01–04 completed. Theme, Text component, primitives, and navigation shell exist.

---

## Goal

Build the four reusable screen header templates that every screen in the app must use. These templates encode the brand identity (navy header with rounded bottom corners), handle safe areas correctly on iOS (Dynamic Island) and Android (status bar), and configure the status bar style automatically.

**After this prompt, no screen should ever hand-roll its own header.** All headers come from these four components.

---

## Critical context: edge-to-edge handling

The app uses **edge-to-edge display** on both iOS and Android (already configured in `app.json` with `"edgeToEdgeEnabled": true`). This means:

- The navy header background must extend to the **physical top** of the screen, behind the status bar icons
- The header **content** (title text, back button, avatar) must use `useSafeAreaInsets().top` as `paddingTop` to sit *below* the status bar
- The status bar style must be set to `light-content` (white icons) on screens with navy headers, `dark-content` (dark icons) on light-themed screens

If this is not done correctly:
- Without `paddingTop: insets.top` → title text sits *under* the status bar icons (unreadable)
- Without `light-content` status bar → status bar icons are dark and invisible on navy
- Without `backgroundColor: transparent` on the status bar → Android draws its own opaque strip and the header sits below it

---

## Files to create

```
src/components/layout/
  HeaderHero.tsx          # Template A — for Home screen only
  HeaderTitle.tsx         # Template B — Title + Subtitle (top-level pages)
  HeaderBack.tsx          # Template C — Back + Title (nested screens)
  HeaderStep.tsx          # Template D — Multi-step flow header
  ScreenContainer.tsx     # Standard screen wrapper with status bar config
  index.ts                # re-exports
```

---

## 1. ScreenContainer

This is a wrapper that every screen uses. It configures the status bar, handles the screen background color, and ensures bottom safe area is respected so content doesn't hide behind the gesture pill.

```tsx
// src/components/layout/ScreenContainer.tsx
import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme';

interface ScreenContainerProps {
  children: React.ReactNode;
  /**
   * 'navy' — top of screen is navy (use for screens with HeaderHero/Title/Back/Step)
   * 'light' — top of screen is light gray (use for screens without a navy header, like NotAuthorized)
   */
  topBackground?: 'navy' | 'light';
  /**
   * 'light' — page content area background (gray50, default)
   * 'white' — pure white background (used for some forms)
   */
  contentBackground?: 'light' | 'white';
  /**
   * Whether to apply bottom safe area padding to the root.
   * Default false because screens with the ClinicalDock tab bar handle their own
   * bottom safe area inside the dock. Set true for full-screen modals or screens
   * without a tab bar.
   */
  applyBottomInset?: boolean;
  style?: ViewStyle;
}

export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  topBackground = 'navy',
  contentBackground = 'light',
  applyBottomInset = false,
  style,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: topBackground === 'navy' ? colors.navy900 : colors.gray50,
          paddingBottom: applyBottomInset ? insets.bottom : 0,
        },
        style,
      ]}
    >
      <StatusBar
        style={topBackground === 'navy' ? 'light' : 'dark'}
        backgroundColor="transparent"
        translucent
      />
      <View
        style={[
          styles.content,
          { backgroundColor: contentBackground === 'white' ? colors.white : colors.gray50 },
        ]}
      >
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
```

**Usage pattern:** every screen wraps its content in `<ScreenContainer>`. The header sits at the top of the children, the content scrolls below it.

---

## 2. HeaderHero (Template A)

Used **only** for the patient home screen. Shows greeting + avatar with the user's status dot.

```tsx
// src/components/layout/HeaderHero.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, radius } from '@/theme';
import { Text, Avatar } from '@/components/primitives';

interface HeaderHeroProps {
  greeting: string;        // "Good evening, jer"
  subtitle?: string;       // "Under care of hh"
  avatarInitials: string;  // "j"
  avatarStatus?: 'active' | 'pending' | 'inactive' | 'urgent' | 'none';
  onAvatarPress?: () => void;
}

export const HeaderHero: React.FC<HeaderHeroProps> = ({
  greeting,
  subtitle,
  avatarInitials,
  avatarStatus = 'active',
  onAvatarPress,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.md }]}>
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
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.navy900,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl,
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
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
});
```

**Visual notes:**
- Background: `navy900`
- Bottom corners: `radius.xxl` (24px) — this is the curved bottom that makes the header look like a card docked at the top
- `paddingTop`: safe area top + 12px gap (so title doesn't kiss the status bar)
- Title uses `<Text variant="screenTitle">` (18px medium) in inverse (white)
- Subtitle uses `<Text variant="caption">` (12px) in inverse with 60% opacity

---

## 3. HeaderTitle (Template B)

Used for top-level destinations: Appointments, My Documents, My Invoices, My Exercises, More, Questionnaires.

```tsx
// src/components/layout/HeaderTitle.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, radius } from '@/theme';
import { Text } from '@/components/primitives';

interface HeaderTitleProps {
  title: string;
  subtitle?: string;
  /**
   * Optional right slot for icons (e.g., search, filter)
   */
  rightElement?: React.ReactNode;
}

export const HeaderTitle: React.FC<HeaderTitleProps> = ({ title, subtitle, rightElement }) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.md }]}>
      <View style={styles.row}>
        <View style={styles.textBlock}>
          <Text variant="screenTitle" color="inverse">{title}</Text>
          {subtitle && (
            <Text variant="caption" color="inverse" style={styles.subtitle}>
              {subtitle}
            </Text>
          )}
        </View>
        {rightElement && <View>{rightElement}</View>}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.navy900,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl,
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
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
});
```

**Key difference from HeaderHero:** no avatar slot, has an optional `rightElement` slot. Otherwise identical visual treatment.

---

## 4. HeaderBack (Template C)

Used for nested screens — screens accessed by navigating *into* something (Personal Info, Exercise Detail, Document Detail, Invoice Detail).

```tsx
// src/components/layout/HeaderBack.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft } from 'lucide-react-native';
import { colors, spacing, radius } from '@/theme';
import { Text, IconButton } from '@/components/primitives';

interface HeaderBackProps {
  title: string;
  subtitle?: string;
  /**
   * Optional override for back behavior. Defaults to navigation.goBack().
   */
  onBack?: () => void;
  /**
   * Optional right slot
   */
  rightElement?: React.ReactNode;
}

export const HeaderBack: React.FC<HeaderBackProps> = ({ title, subtitle, onBack, rightElement }) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const handleBack = onBack ?? (() => navigation.goBack());

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.topRow}>
        <IconButton
          icon={ArrowLeft}
          onPress={handleBack}
          variant="inverse"
          size="sm"
          accessibilityLabel="Go back"
        />
        {rightElement}
      </View>
      <View style={styles.titleBlock}>
        <Text variant="screenTitle" color="inverse">{title}</Text>
        {subtitle && (
          <Text variant="caption" color="inverse" style={styles.subtitle}>
            {subtitle}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.navy900,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  titleBlock: {
    // Title sits below the back row
  },
  subtitle: {
    opacity: 0.6,
    marginTop: 2,
  },
});
```

**Visual notes:**
- Back arrow at top-left, optional right element top-right
- Title sits below the row
- Same navy background + rounded bottom corners as other headers

---

## 5. HeaderStep (Template D)

Used for multi-step flows: patient onboarding, physio practice setup, pre-assessment forms.

```tsx
// src/components/layout/HeaderStep.tsx
import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft } from 'lucide-react-native';
import { colors, spacing, radius } from '@/theme';
import { Text, IconButton } from '@/components/primitives';

interface HeaderStepProps {
  title: string;
  subtitle?: string;
  currentStep: number;       // 1-indexed
  totalSteps: number;
  onBack?: () => void;
  /**
   * Optional "Save for later" action. If provided, renders a text link in the top right.
   */
  onSaveForLater?: () => void;
}

export const HeaderStep: React.FC<HeaderStepProps> = ({
  title,
  subtitle,
  currentStep,
  totalSteps,
  onBack,
  onSaveForLater,
}) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const handleBack = onBack ?? (() => navigation.goBack());

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.topRow}>
        <IconButton
          icon={ArrowLeft}
          onPress={handleBack}
          variant="inverse"
          size="sm"
          accessibilityLabel="Go back"
        />
        <View style={styles.topRight}>
          <Text variant="helper" color="inverse" style={{ opacity: 0.7 }}>
            Step {currentStep} of {totalSteps}
          </Text>
          {onSaveForLater && (
            <>
              <Text variant="helper" color="inverse" style={{ opacity: 0.4 }}>·</Text>
              <Pressable onPress={onSaveForLater} accessibilityRole="button" accessibilityLabel="Save for later">
                <Text variant="helper" style={{ color: '#97C459' }}>Save for later</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
      <View style={styles.progressRow}>
        {Array.from({ length: totalSteps }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.segment,
              i < currentStep ? styles.segmentActive : styles.segmentInactive,
            ]}
          />
        ))}
      </View>
      <Text variant="sectionTitle" color="inverse">{title}</Text>
      {subtitle && (
        <Text variant="helper" color="inverse" style={styles.subtitle}>{subtitle}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.navy900,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: spacing.md,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  segmentActive: {
    backgroundColor: colors.brandGreen500,
  },
  segmentInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  subtitle: {
    opacity: 0.6,
    marginTop: 3,
  },
});
```

**Visual notes:**
- Top row has back button on the left, step counter + optional "Save for later" on the right
- Progress segments below the row (one per step, filled green for completed/current, dim white for upcoming)
- Title and subtitle below the segments

---

## 6. Index re-exports

```ts
// src/components/layout/index.ts
export { ScreenContainer } from './ScreenContainer';
export { HeaderHero } from './HeaderHero';
export { HeaderTitle } from './HeaderTitle';
export { HeaderBack } from './HeaderBack';
export { HeaderStep } from './HeaderStep';
```

---

## Usage examples

### Patient home screen
```tsx
import { ScreenContainer, HeaderHero } from '@/components/layout';

export function PatientHomeScreen() {
  const user = usePatientUser();
  return (
    <ScreenContainer topBackground="navy">
      <HeaderHero
        greeting={`Good evening, ${user?.fullName}`}
        subtitle="Under care of Dr. Adebayo"
        avatarInitials="j"
        avatarStatus="active"
      />
      {/* Scrollable content goes here */}
    </ScreenContainer>
  );
}
```

### My Invoices screen
```tsx
<ScreenContainer topBackground="navy">
  <HeaderTitle title="My invoices" subtitle="Payments and receipts" />
  {/* content */}
</ScreenContainer>
```

### Personal Info screen
```tsx
<ScreenContainer topBackground="navy">
  <HeaderBack title="Personal info" />
  {/* content */}
</ScreenContainer>
```

### Onboarding Step 1
```tsx
<ScreenContainer topBackground="navy">
  <HeaderStep
    title="Tell us about yourself"
    subtitle="Helps your physiotherapist prepare"
    currentStep={1}
    totalSteps={3}
    onSaveForLater={() => {/* persist draft */}}
  />
  {/* form */}
</ScreenContainer>
```

---

## Acceptance criteria

- [ ] All 5 files created
- [ ] All headers use `useSafeAreaInsets().top` for paddingTop — never hardcoded
- [ ] All headers have `borderBottomLeftRadius` and `borderBottomRightRadius` of `radius.xxl` (24px)
- [ ] All headers use `backgroundColor: colors.navy900`
- [ ] All title/subtitle text uses `color="inverse"` (white)
- [ ] `ScreenContainer` configures `<StatusBar>` correctly based on `topBackground` prop
- [ ] On Android, the status bar icons are visible (light on navy, dark on light)
- [ ] On iOS with Dynamic Island, header content sits below the island
- [ ] Back button in HeaderBack and HeaderStep defaults to `navigation.goBack()` but is overridable

---

## Visual verification (compare to design previews)

After running this prompt, replace the existing PatientHomeScreen placeholder content with the HeaderHero usage example. The result should:

1. Show navy bleeding to the very top of the screen (behind status bar)
2. Status bar icons should be **white** (light-content style)
3. Title "Good evening, jer" should sit *below* the status bar with a small gap
4. Bottom corners of the navy header should be visibly rounded (24px curve)
5. Avatar should sit at the right edge with status dot visible

If any of these visual properties don't match, the issue is in this prompt's implementation — not in design or Android configuration.

---

## What NOT to do

- Do not use `<SafeAreaView>` from `react-native-safe-area-context` to wrap the entire screen — it eats the top inset with the wrong background color. Use the manual `paddingTop: insets.top` pattern instead.
- Do not hardcode `paddingTop: 44` or similar — different devices have different status bar heights. Always use insets.
- Do not put `<StatusBar>` inside each header — it goes in ScreenContainer so each screen only configures it once.
- Do not create additional header variants. If a screen needs something different, raise it as a discussion before adding to this set.
- Do not use the `Stack.Screen` header from `@react-navigation/native-stack`. All screens use `headerShown: false` and render these custom headers as the first child of ScreenContainer.
