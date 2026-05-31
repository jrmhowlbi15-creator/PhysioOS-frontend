# Prompt 07 — Bottom sheet system

**Prerequisite:** Prompts 01–06 completed.

---

## Goal

Build a reusable bottom sheet system that replaces all default React Native `Alert.alert()` and centered-dialog modals. Every confirmation, error, action menu, and detail-popup in the app uses this system.

The bottom sheet is the modern native pattern on both iOS and Android — slides up from the bottom, has a drag handle, can snap to multiple heights, and respects safe areas.

---

## Library

Use `@gorhom/bottom-sheet` v5 (industry standard, works on iOS, Android, and web via React Native Web). If not installed, add:

```bash
npm install @gorhom/bottom-sheet
```

This requires `react-native-reanimated` and `react-native-gesture-handler` (likely already installed as part of Expo setup, but verify).

---

## Files to create

```
src/components/feedback/
  BottomSheet.tsx              # the wrapper component
  BottomSheetProvider.tsx      # imperative API provider (renders sheet from anywhere)
  ErrorSheet.tsx               # specialized sheet for error states (used by Invalid link)
  ActionSheet.tsx              # specialized sheet for action menus
  ConfirmSheet.tsx             # specialized sheet for confirmations
  index.ts
```

Plus integration:

```
App.tsx                        # wrap RootNavigator with BottomSheetProvider
```

---

## 1. BottomSheetProvider — the imperative API

The goal is to let any component show a sheet from anywhere in the app without needing to manage local state:

```tsx
const { showSheet, hideSheet } = useBottomSheet();
showSheet(<ErrorSheet title="Oops" message="..." />);
```

This requires a global provider rendered at the app root.

```tsx
// src/components/feedback/BottomSheetProvider.tsx
import React, { createContext, useContext, useRef, useState, useCallback } from 'react';
import { BottomSheetModal, BottomSheetModalProvider, BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import { colors } from '@/theme';
import { useHaptics } from '@/hooks/useHaptics';

interface BottomSheetContextValue {
  showSheet: (content: React.ReactNode, options?: ShowSheetOptions) => void;
  hideSheet: () => void;
}

interface ShowSheetOptions {
  /**
   * Snap points. Use percentages (e.g., '60%') or pixel values (e.g., 300).
   * Default: ['auto'] which sizes to content.
   */
  snapPoints?: (string | number)[];
  /**
   * Whether tapping the backdrop dismisses the sheet. Default true.
   */
  dismissible?: boolean;
}

const BottomSheetContext = createContext<BottomSheetContextValue | null>(null);

export const BottomSheetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const sheetRef = useRef<BottomSheetModal>(null);
  const [content, setContent] = useState<React.ReactNode>(null);
  const [snapPoints, setSnapPoints] = useState<(string | number)[]>(['auto']);
  const [dismissible, setDismissible] = useState(true);
  const haptics = useHaptics();

  const showSheet = useCallback((c: React.ReactNode, options?: ShowSheetOptions) => {
    setContent(c);
    setSnapPoints(options?.snapPoints ?? ['auto']);
    setDismissible(options?.dismissible ?? true);
    requestAnimationFrame(() => {
      sheetRef.current?.present();
      haptics.trigger('light');
    });
  }, [haptics]);

  const hideSheet = useCallback(() => {
    sheetRef.current?.dismiss();
  }, []);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.55}
        pressBehavior={dismissible ? 'close' : 'none'}
      />
    ),
    [dismissible]
  );

  return (
    <BottomSheetContext.Provider value={{ showSheet, hideSheet }}>
      <BottomSheetModalProvider>
        {children}
        <BottomSheetModal
          ref={sheetRef}
          snapPoints={snapPoints}
          enableDynamicSizing={snapPoints[0] === 'auto'}
          enablePanDownToClose={dismissible}
          backdropComponent={renderBackdrop}
          handleIndicatorStyle={{ backgroundColor: colors.gray200, width: 36, height: 4 }}
          backgroundStyle={{ backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}
          onDismiss={() => setContent(null)}
        >
          <BottomSheetView>{content}</BottomSheetView>
        </BottomSheetModal>
      </BottomSheetModalProvider>
    </BottomSheetContext.Provider>
  );
};

export function useBottomSheet() {
  const ctx = useContext(BottomSheetContext);
  if (!ctx) throw new Error('useBottomSheet must be used within BottomSheetProvider');
  return ctx;
}
```

**Key behaviors:**
- `'auto'` snap point uses `enableDynamicSizing` to fit content
- Backdrop fades in at 55% opacity navy tint
- Drag handle is 36x4px gray (matches design)
- Top corners are 24px radius (matches design)
- Light haptic when sheet appears
- Pan-down-to-close enabled by default

---

## 2. App.tsx integration

```tsx
// App.tsx
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetProvider } from '@/components/feedback';
import { RootNavigator } from '@/navigation/RootNavigator';
// ... font loading, etc.

export default function App() {
  // ... font loading logic
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <BottomSheetProvider>
          <RootNavigator />
        </BottomSheetProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
```

The order matters: `GestureHandlerRootView` outermost, then `SafeAreaProvider`, then `BottomSheetProvider`, then the navigator.

---

## 3. ErrorSheet — for error states like "Invalid link"

```tsx
// src/components/feedback/ErrorSheet.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LucideIcon } from 'lucide-react-native';
import { colors, spacing, radius } from '@/theme';
import { Text, Button } from '@/components/primitives';
import { useBottomSheet } from './BottomSheetProvider';

interface ErrorSheetAction {
  label: string;
  description?: string;
  icon: LucideIcon;
  onPress: () => void;
}

interface ErrorSheetProps {
  title: string;
  message: string;
  /**
   * Optional pasted content to show (truncated) so user can see what was wrong.
   * Used by Invalid link sheet to show the paste content.
   */
  pastedContent?: string;
  /**
   * Up to 3 recovery actions.
   */
  actions: ErrorSheetAction[];
  cancelLabel?: string;
}

export const ErrorSheet: React.FC<ErrorSheetProps> = ({
  title,
  message,
  pastedContent,
  actions,
  cancelLabel = 'Cancel',
}) => {
  const insets = useSafeAreaInsets();
  const { hideSheet } = useBottomSheet();

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom + spacing.lg, spacing.xxxl) }]}>
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          {/* Use LinkOff or AlertCircle icon — passed via wrapper or imported here */}
        </View>
        <Text variant="screenTitle" align="center" style={{ marginTop: spacing.md }}>{title}</Text>
        <Text variant="caption" color="secondary" align="center" style={{ marginTop: 4 }}>
          {message}
        </Text>
      </View>

      {pastedContent && (
        <View style={styles.pastedBlock}>
          <Text variant="micro" color="tertiary">YOU PASTED</Text>
          <Text variant="helper" color="secondary" numberOfLines={1} style={{ marginTop: 4 }}>
            {pastedContent}
          </Text>
        </View>
      )}

      <View style={styles.actionsList}>
        {actions.slice(0, 3).map((action, i) => {
          const Icon = action.icon;
          return (
            <Pressable
              key={i}
              onPress={() => { hideSheet(); action.onPress(); }}
              style={styles.actionRow}
              accessibilityRole="button"
              accessibilityLabel={action.label}
            >
              <View style={styles.actionIcon}>
                <Icon size={16} color={colors.brandGreen700} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodyMedium">{action.label}</Text>
                {action.description && (
                  <Text variant="micro" color="tertiary" style={{ marginTop: 2 }}>{action.description}</Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>

      <Button
        label={cancelLabel}
        variant="ghost"
        onPress={hideSheet}
        fullWidth
      />
    </View>
  );
};

// Import Pressable from react-native at the top of the file
import { Pressable } from 'react-native';

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.danger50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pastedBlock: {
    backgroundColor: colors.gray50,
    borderRadius: radius.md,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
  },
  actionsList: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 0.5,
    borderColor: colors.gray200,
  },
  actionIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm + 2,
    backgroundColor: colors.brandGreen50,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
```

**Note on the icon prop:** the ErrorSheet uses a generic icon in the top circle. Pass it as a prop:

```tsx
import { LinkOff } from 'lucide-react-native';

interface ErrorSheetProps {
  // ...
  icon?: LucideIcon; // default to AlertCircle
}
```

And render with the appropriate sizing inside the circle.

---

## 4. ActionSheet — for menus of actions

For cases where you need to present a list of actions (e.g., tapping an exercise might show "Mark complete / Add to favorites / Share / Report issue").

```tsx
// src/components/feedback/ActionSheet.tsx
// Similar structure to ErrorSheet but without the error icon header
// Just a title (optional) and a list of action rows
```

The agent should implement this following the same pattern as ErrorSheet but with a simpler header (just a title, no error icon) and a similar action list.

---

## 5. ConfirmSheet — for yes/no confirmations

For destructive or important confirmations like "Delete this exercise?", "Sign out?", "Cancel appointment?".

```tsx
// src/components/feedback/ConfirmSheet.tsx
interface ConfirmSheetProps {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;  // makes confirm button danger variant
  onConfirm: () => void;
}
```

Two buttons stacked vertically: confirm (primary or destructive variant) on top, cancel (ghost variant) below.

---

## 6. Re-exports

```ts
// src/components/feedback/index.ts
export { BottomSheetProvider, useBottomSheet } from './BottomSheetProvider';
export { ErrorSheet } from './ErrorSheet';
export { ActionSheet } from './ActionSheet';
export { ConfirmSheet } from './ConfirmSheet';
```

---

## Usage examples

### Invalid link error
```tsx
import { useBottomSheet, ErrorSheet } from '@/components/feedback';
import { Clipboard, QrCode, HelpCircle, LinkOff } from 'lucide-react-native';

function PatientCreateAccountScreen() {
  const { showSheet } = useBottomSheet();

  const handleInvalidLink = (pastedValue: string) => {
    showSheet(
      <ErrorSheet
        icon={LinkOff}
        title="Invitation not recognized"
        message="This code may have expired or been copied incompletely"
        pastedContent={pastedValue}
        actions={[
          { label: 'Paste again', description: 'Make sure the full link is copied', icon: Clipboard, onPress: () => {/* paste */} },
          { label: 'Scan QR code', description: 'If your physio has shared one', icon: QrCode, onPress: () => {/* nav */} },
          { label: 'I need help', description: 'Contact support', icon: HelpCircle, onPress: () => {/* nav */} },
        ]}
      />
    );
  };

  // ...
}
```

### Sign out confirmation
```tsx
showSheet(
  <ConfirmSheet
    title="Sign out?"
    message="You'll need to sign in again to access your account."
    confirmLabel="Sign out"
    destructive
    onConfirm={signOut}
  />
);
```

---

## Acceptance criteria

- [ ] `@gorhom/bottom-sheet` v5 installed
- [ ] `BottomSheetProvider` wraps the navigator in App.tsx
- [ ] `useBottomSheet()` returns `showSheet` and `hideSheet` functions
- [ ] Sheets render from any component without local state
- [ ] Drag handle visible at top of sheet (36x4px gray)
- [ ] Top corners rounded at 24px
- [ ] Backdrop at 55% navy-tinted opacity
- [ ] Backdrop tap dismisses by default (configurable)
- [ ] Pan-down-to-close works on iOS and Android
- [ ] Light haptic fires on sheet present
- [ ] Bottom padding respects safe area (gesture pill not overlapping)
- [ ] `ErrorSheet`, `ActionSheet`, `ConfirmSheet` all render correctly
- [ ] No use of `Alert.alert()` anywhere in the app going forward

---

## What NOT to do

- Do not use the deprecated `Modal` component from react-native for any user-facing dialogs
- Do not stack multiple sheets at the same time — only one at a time
- Do not put a sheet inside a screen file as local state — always go through the provider
- Do not skip the haptic feedback — it's part of the native feel
- Do not auto-dismiss sheets after a timeout — sheets are dismissed by user action only

---

## Critical: replacing existing Alert.alert calls

If the existing codebase has any `Alert.alert(...)` calls (e.g., the Invalid link dialog from the original Android screenshot), replace them with `showSheet(<ErrorSheet ... />)` calls.

Search the codebase for `Alert.alert` and replace each instance:
- For error states → `ErrorSheet`
- For confirmations → `ConfirmSheet`
- For action menus → `ActionSheet`
- For simple notifications without actions → use the Toast system from Prompt 08 instead
