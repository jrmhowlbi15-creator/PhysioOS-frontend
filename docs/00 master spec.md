# PhysioData Africa — Master Spec

This document is the source of truth for the design system, role architecture, and compliance rules. Every other prompt in this folder references this file. **Read this first before executing any other prompt.**

---

## 1. Product overview

**PhysioData Africa** is a React Native app that runs on iOS, Android, and web (via React Native Web). It serves two roles: **patients** (home program tracking, appointments, communication with their physio) and **physiotherapists** (patient management, prescribing programs, clinical documentation).

The app must comply with:
- Nigeria Data Protection Act (NDPA) 2023
- National Health Act 2014 (patient ownership of health data)
- MDCN/MRTB clinical responsibility principles

---

## 2. Tech stack contract

- **Framework:** React Native (latest stable) with TypeScript
- **Web target:** React Native Web
- **Navigation:** `@react-navigation/native` with `@react-navigation/native-stack` and `@react-navigation/bottom-tabs`
- **State:** Zustand for client state; the data layer (API client) is separate and assumed to exist
- **Bottom sheets:** `@gorhom/bottom-sheet`
- **Safe areas:** `react-native-safe-area-context`
- **Icons:** `lucide-react-native` (the React Native port of the icon set used in design previews)
- **Haptics:** `expo-haptics` (or `react-native-haptic-feedback` if not on Expo)
- **Animations:** `react-native-reanimated` v3
- **Forms:** `react-hook-form` with `zod` for validation
- **Async storage:** `@react-native-async-storage/async-storage` for non-sensitive UI state; secure storage (`expo-secure-store` or equivalent) for tokens

If any of these are not yet installed, the agent must add them via the package manager before referencing them.

---

## 3. Brand identity

### Colors (use these exact values everywhere)

```
// Primary brand
brand-green-50:   #E1F5EE
brand-green-100:  #9FE1CB
brand-green-500:  #1D9E75   // primary action color
brand-green-700:  #0F6E56   // primary text on green-50, dark green
brand-green-900:  #04342C

// Surface
navy-900:    #0E1F2C   // header background
navy-800:    #1A2D3D   // header pressed/hover
gray-50:     #F5F7F8   // page background
gray-100:    #F1EFE8
gray-200:    #D3D1C7   // dividers, light borders
gray-400:    #B4B2A9   // disabled text, muted icons
gray-600:    #888780   // secondary text, helper text
gray-700:    #5F5E5A   // body text
gray-900:    #0E1F2C   // primary text (same as navy-900)

// Semantic
success-50:  #E1F5EE
success-700: #0F6E56
warning-50:  #FAEEDA
warning-700: #854F0B
warning-900: #633806
danger-50:   #FCEBEB
danger-700:  #A32D2D
info-50:     #E6F1FB
info-700:    #185FA5
info-900:    #0C447C
```

These values must be exposed as a single theme module (see Prompt 01).

### Typography

The app uses a **hand-drawn / handwritten primary font** for all UI text. The exact font file will be provided by the user. The font has a casual but legible character.

- Primary font: `PhysioFont-Regular`, `PhysioFont-Medium` (weight 500)
- Fallback stack: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
- Monospace (used for codes, IDs): `ui-monospace, SFMono-Regular, "Menlo", "Consolas", monospace`

**Font weights used:** 400 (regular) and 500 (medium) only. No 600/700.

**Font sizes:**
- 22px: hero headlines (Role selection)
- 18px: screen titles
- 17px: section headlines on detail screens
- 16px: large body
- 14px: standard body, button labels
- 13px: input field text
- 12px: secondary body, captions
- 11px: small labels, helper text
- 10px: micro labels, uppercase tracked labels (with letter-spacing 0.8px)

### Spacing scale

Use these values; do not introduce arbitrary numbers.

```
spacing-1:  4px
spacing-2:  8px
spacing-3:  12px
spacing-4:  16px
spacing-5:  20px
spacing-6:  24px
spacing-7:  28px
spacing-8:  32px
```

### Border radii

```
radius-sm:  6px   // small chips, tiny pills
radius-md:  10px  // input fields, small buttons
radius-lg:  14px  // cards, larger buttons
radius-xl:  20px  // pill-style chips
radius-2xl: 24px  // header bottom corners, sheet top corners
radius-full: 9999px // circles, full pills
```

---

## 4. Role architecture (CRITICAL — NDPA compliance)

The app has two distinct roles: **patient** and **physio**. These roles must be enforced at three layers:

### Layer 1: Authentication

- After sign-in, the auth response must include the user's role (`'patient'` or `'physio'`) and the user's ID.
- The role is stored in the auth state and is the single source of truth for which navigation tree to render.
- The role can never be changed client-side. There is no "switch role" button anywhere in the app.

### Layer 2: Navigation

- Two completely separate navigation trees: `PatientStack` and `PhysioStack`.
- The root navigator decides which stack to render based on the auth role.
- There is no shared parent that contains both stacks. They cannot cross-link.

```ts
// Pseudocode
function RootNavigator() {
  const { role } = useAuth();
  if (!role) return <AuthStack />;   // role-selection, sign-in, onboarding
  if (role === 'patient') return <PatientStack />;
  if (role === 'physio') return <PhysioStack />;
}
```

### Layer 3: Component-level guards

- Every screen component declares which role it belongs to via a `role` prop on its route definition.
- A `<RoleGuard>` higher-order component wraps any screen that handles sensitive data; it verifies the current user's role matches the screen's expected role and crashes-out / redirects to a "not authorized" screen if mismatched.
- Patient screens NEVER import physio components. Physio screens NEVER import patient screens. Shared primitives (Button, Card, etc.) are role-agnostic.

### Forbidden patterns

The agent MUST NOT generate:
- Any UI element on a patient screen that exposes physio-only data (other patients, clinical notes from other physios, billing breakdowns, system administration)
- Any "view as patient" / "view as physio" toggle
- Any unified inbox / unified search across roles
- Any URL pattern or deep link that crosses roles
- Any global modal that could appear in either role's stack

### Data scoping

- Patient API calls automatically include only the patient's own data; the API client must be configured to filter by user ID at the request level
- Patient documents endpoint returns only documents shared with this specific patient by their assigned physio
- Patient messages endpoint returns only the patient–physio thread for this assignment
- Physio API calls return only the patients assigned to that physio (via clinic membership)

---

## 5. Component classification system

Every interactive element designed must be classified as:

- **CORE**: Must work, must be wired to existing backend, ship fully functional
- **EXTEND**: UI exists but requires backend extension; must be either (a) rendered with a "Coming soon" toast on tap, or (b) hidden via a feature flag until backend is ready
- **OPTIONAL**: Pure design enhancement, can be omitted without breaking the screen

When a prompt specifies an element as EXTEND, the agent must:
1. Render the visual component
2. Wire onPress to a placeholder handler that calls `showComingSoonToast()` from the toast utility
3. Add a `// TODO: backend integration` comment

When a prompt specifies an element as OPTIONAL, the agent must:
1. Implement it as written
2. Make sure removing it doesn't cascade-break the layout

---

## 6. Platform-specific behaviors (hybrid approach)

The visual design is identical across iOS, Android, and web. The following behaviors are platform-specific and must use platform-native APIs:

| Behavior | iOS | Android | Web |
|----------|-----|---------|-----|
| Date picker | iOS wheel picker (`@react-native-community/datetimepicker` modal mode) | Material calendar grid (same library, different display) | Native HTML date input |
| Action sheet | iOS bottom action sheet (`@expo/react-native-action-sheet`) | Material 3 bottom sheet | Modal dropdown |
| Pull-to-refresh | `RefreshControl` (iOS spring) | `RefreshControl` (Android Material) | No-op or scroll-to-refresh |
| Switch | iOS-style Switch | Android Material Switch | Web checkbox styled as switch |
| Status bar | `barStyle="light-content"` on dark headers, `"dark-content"` on light | Same API, different rendering | N/A |
| Hardware back button | N/A | Must be handled with `BackHandler` | Browser back |
| Haptics | Full Taptic Engine via `expo-haptics` | Vibration with reduced range | No-op |
| Keyboard avoidance | `KeyboardAvoidingView behavior="padding"` | `behavior="height"` | N/A |
| Safe area | top + bottom (Dynamic Island, gesture pill) | top + bottom (notch + nav bar) | none |

The agent must use `Platform.OS` checks or platform-specific file extensions (`.ios.tsx`, `.android.tsx`, `.web.tsx`) for these behaviors. The visual design (colors, layout, typography) does NOT change across platforms.

---

## 7. Accessibility minimums

- Every interactive element must have an `accessibilityLabel`
- Every icon-only button must have an `accessibilityLabel` describing the action
- Touch targets must be minimum 44x44pt
- Color must never be the only indicator of state (always pair with icon, text, or shape)
- Focus order must follow visual order
- Form errors must be announced to screen readers (use `accessibilityLiveRegion="polite"` on error messages)

---

## 8. File structure expectation

Generate code into this structure (create directories as needed):

```
src/
  theme/
    tokens.ts          # exported color, spacing, radius, typography constants
    types.ts           # TypeScript types for theme
    index.ts           # re-exports
  components/
    primitives/        # Button, Card, Input, Chip, Checkbox, Avatar, Badge
    layout/            # ScreenContainer, HeaderTemplateA-D
    feedback/          # Toast, BottomSheet wrapper, EmptyState
    navigation/        # ClinicalDock (the bottom nav)
  screens/
    auth/              # RoleSelection, PhysioSignIn, PatientCreateAccount
    patient/           # All patient-only screens
    physio/            # All physio-only screens
    shared/            # Screens both roles use (rare)
  navigation/
    RootNavigator.tsx
    PatientStack.tsx
    PhysioStack.tsx
    AuthStack.tsx
    types.ts           # Route param types
    guards.tsx         # RoleGuard HOC
  hooks/
    useAuth.ts
    useRole.ts
    useHaptics.ts
  state/
    auth.store.ts      # Zustand store
  utils/
    toast.ts           # showToast, showComingSoonToast
    platform.ts        # platform-specific utilities
  types/
    user.ts            # User, Role, Patient, Physio types
```

The agent should not delete or restructure existing folders; if conflicts exist, the agent must surface them and ask before destructive actions.

---

## 9. Convention rules

- All files use TypeScript (`.ts` / `.tsx`)
- Components are functional with React hooks; no class components
- Styling uses StyleSheet.create at the bottom of the component file (or a co-located `.styles.ts` for complex screens)
- Do not use inline styles except for dynamic values
- Use named exports; avoid default exports for components
- One component per file; the file name matches the component name (PascalCase)
- Imports order: React, React Native, third-party, internal absolute paths, relative paths, types, styles
- No `any` types unless explicitly justified in a comment
- All async operations have try/catch with user-facing error handling

---

## 10. How to use the rest of the prompts in this folder

Read prompts in numerical order. Each prompt is self-contained but assumes earlier prompts have been completed:

- `01-design-tokens.md` — sets up the theme module (run first)
- `02-typography.md` — fonts and text component
- `03-component-primitives.md` — Button, Card, Input, etc.
- `04-navigation-shell.md` — Root navigator + role guards (depends on 01–03)
- (further prompts continue from here, added incrementally)

The user (Claude conversation owner) will provide additional prompts as design work progresses. Do not preempt those by generating screens not yet specified.
