# Prompt 04 — Navigation shell and role-based access control

**Prerequisite:** Prompts 01–03 completed. Theme, Text, and primitive components exist.

---

## Goal

Set up the navigation skeleton for the entire app with **strict role separation** between patients and physiotherapists. This is the most architecturally important prompt in the foundation. Get this wrong, and the app leaks data across roles in ways that violate NDPA 2023 and clinical responsibility law.

**Read Section 4 of `00-MASTER-SPEC.md` (Role architecture) before starting. The patterns described there are non-negotiable.**

---

## Context: why role separation is non-negotiable

This is a healthcare app handling patient data in Nigeria under NDPA 2023 and NHA 2014. Patients own their health data. Physiotherapists hold custodial access only to patients assigned to them. The app must structurally prevent cross-role data leakage:

- A patient must never see another patient's data
- A patient must never see physio-only screens, controls, or admin features
- A physiotherapist must never see another physio's patients
- There must be no client-side toggle, deep link, or hidden route that crosses these boundaries

Implementing role separation as a navigation-tree decision (not as conditional rendering inside shared screens) is the safest pattern. **There is no shared root that contains both stacks.** The two trees are entirely separate.

---

## Files to create

```
src/
  state/
    auth.store.ts              # Zustand auth store
  hooks/
    useAuth.ts                 # selector hook over auth store
    useRole.ts                 # role-aware selector
  navigation/
    types.ts                   # all route param types
    RootNavigator.tsx          # decides which stack to render
    AuthStack.tsx              # role selection, sign-in, account creation
    PatientStack.tsx           # patient tabs + nested screens
    PhysioStack.tsx            # physio tabs + nested screens
    PatientTabs.tsx            # the bottom tab navigator for patients
    PhysioTabs.tsx             # the bottom tab navigator for physios
    guards.tsx                 # RoleGuard HOC
  screens/
    auth/
      RoleSelectionScreen.tsx  # placeholder: "I'm a patient" / "I'm a physio"
      PhysioSignInScreen.tsx   # placeholder
      PatientCreateAccountScreen.tsx # placeholder
      NotAuthorizedScreen.tsx  # rendered if RoleGuard fails
    patient/
      PatientHomeScreen.tsx    # placeholder
    physio/
      PhysioDashboardScreen.tsx # placeholder
  types/
    user.ts                    # User, Role types
```

Placeholders are minimal — just a screen with a `<Text variant="screenTitle">` that confirms it rendered. Full screen implementations come in later prompts.

---

## 1. User and role types

```ts
// src/types/user.ts
export type Role = 'patient' | 'physio';

export interface BaseUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  createdAt: string;
}

export interface PatientUser extends BaseUser {
  role: 'patient';
  assignedPhysioId: string | null;
  onboardingComplete: boolean;
}

export interface PhysioUser extends BaseUser {
  role: 'physio';
  clinicId: string | null;
  mdcnRegistration: string | null;
  registrationVerified: boolean;
  onboardingComplete: boolean;
}

export type User = PatientUser | PhysioUser;
```

Note the discriminated union on `role`. TypeScript will narrow correctly inside `if (user.role === 'patient')` blocks, preventing accidental access to physio-only fields on a patient and vice versa.

---

## 2. Auth store

```ts
// src/state/auth.store.ts
import { create } from 'zustand';
import { User, Role } from '@/types/user';

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true, // start in loading state until session restoration completes
  error: null,
  setUser: (user) => set({ user, loading: false, error: null }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error, loading: false }),
  signOut: () => set({ user: null, loading: false, error: null }),
}));
```

The `user` field is the source of truth for role. **Do not store `role` separately anywhere.** When a screen needs the role, it reads it from `user.role`.

The actual session restoration logic (reading the stored auth token, fetching the user profile) is an **EXTEND** concern; for now, the store starts with `loading: false, user: null` and the agent should add a `// TODO: implement session restoration` comment in a hook or app entry point.

---

## 3. Auth hooks

```ts
// src/hooks/useAuth.ts
import { useAuthStore } from '@/state/auth.store';

export function useAuth() {
  return useAuthStore();
}

export function useUser() {
  return useAuthStore((s) => s.user);
}
```

```ts
// src/hooks/useRole.ts
import { useAuthStore } from '@/state/auth.store';
import { Role } from '@/types/user';

export function useRole(): Role | null {
  return useAuthStore((s) => s.user?.role ?? null);
}

export function usePatientUser() {
  const user = useAuthStore((s) => s.user);
  if (user?.role !== 'patient') return null;
  return user;
}

export function usePhysioUser() {
  const user = useAuthStore((s) => s.user);
  if (user?.role !== 'physio') return null;
  return user;
}
```

`usePatientUser` and `usePhysioUser` return null if the role doesn't match — this is intentional and lets components fail safely.

---

## 4. Route param types

```ts
// src/navigation/types.ts
import { NavigatorScreenParams } from '@react-navigation/native';

// ----- Auth stack -----
export type AuthStackParamList = {
  RoleSelection: undefined;
  PhysioSignIn: undefined;
  PatientCreateAccount: { invitationCode?: string } | undefined;
  NotAuthorized: { reason?: string } | undefined;
};

// ----- Patient -----
export type PatientTabParamList = {
  PatientHome: undefined;
  PatientExercises: undefined;
  PatientMessages: undefined;
  PatientProgress: undefined;
  PatientProfile: undefined;
};

export type PatientStackParamList = {
  PatientTabs: NavigatorScreenParams<PatientTabParamList>;
  PatientAppointments: undefined;
  PatientDocuments: undefined;
  PatientInvoices: undefined;
  PatientQuestionnaires: undefined;
  PatientExerciseDetail: { exerciseId: string };
  PatientPersonalInfo: undefined;
  PatientAppSettings: undefined;
  PatientPrivacy: undefined;
  PatientNotifications: undefined;
  PatientHelp: undefined;
};

// ----- Physio -----
export type PhysioTabParamList = {
  PhysioDashboard: undefined;
  PhysioPatients: undefined;
  PhysioMessages: undefined;
  PhysioLibrary: undefined;
  PhysioProfile: undefined;
};

export type PhysioStackParamList = {
  PhysioTabs: NavigatorScreenParams<PhysioTabParamList>;
  PhysioPatientDetail: { patientId: string };
  PhysioPrescribeProgram: { patientId: string };
  PhysioOnboarding: undefined;
  PhysioPracticeSettings: undefined;
};

// Root - never combines patient & physio param lists
export type RootParamList =
  | { stack: 'auth'; params: AuthStackParamList }
  | { stack: 'patient'; params: PatientStackParamList }
  | { stack: 'physio'; params: PhysioStackParamList };
```

The `RootParamList` is a discriminated union, NOT a combined object. There is no global type that contains both `PatientHome` and `PhysioDashboard` — they live in separate worlds.

---

## 5. Root navigator

```tsx
// src/navigation/RootNavigator.tsx
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '@/hooks/useAuth';
import { AuthStack } from './AuthStack';
import { PatientStack } from './PatientStack';
import { PhysioStack } from './PhysioStack';
import { colors } from '@/theme';

export function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.navy900 }}>
        <ActivityIndicator color={colors.brandGreen500} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {!user && <AuthStack />}
      {user?.role === 'patient' && <PatientStack />}
      {user?.role === 'physio' && <PhysioStack />}
    </NavigationContainer>
  );
}
```

This is the root decision point. Note that:
- Only ONE of the three stacks renders at any time
- There is no shared parent above them
- Switching role is impossible without a sign-out (which clears `user`, returning to AuthStack)

---

## 6. Auth stack

```tsx
// src/navigation/AuthStack.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthStackParamList } from './types';
import { RoleSelectionScreen } from '@/screens/auth/RoleSelectionScreen';
import { PhysioSignInScreen } from '@/screens/auth/PhysioSignInScreen';
import { PatientCreateAccountScreen } from '@/screens/auth/PatientCreateAccountScreen';
import { NotAuthorizedScreen } from '@/screens/auth/NotAuthorizedScreen';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthStack() {
  return (
    <Stack.Navigator
      initialRouteName="RoleSelection"
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
      <Stack.Screen name="PhysioSignIn" component={PhysioSignInScreen} />
      <Stack.Screen name="PatientCreateAccount" component={PatientCreateAccountScreen} />
      <Stack.Screen name="NotAuthorized" component={NotAuthorizedScreen} />
    </Stack.Navigator>
  );
}
```

`headerShown: false` because every screen has its own custom header (Templates A/B/C/D from later prompts).

---

## 7. Patient stack and tabs

```tsx
// src/navigation/PatientStack.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PatientStackParamList } from './types';
import { PatientTabs } from './PatientTabs';
import { withRoleGuard } from './guards';
// Placeholder screens — full implementations in later prompts
import { PatientHomeScreen } from '@/screens/patient/PatientHomeScreen';

const Stack = createNativeStackNavigator<PatientStackParamList>();

// Wrap every screen in RoleGuard — defense in depth
const Tabs = withRoleGuard(PatientTabs, 'patient');

export function PatientStack() {
  return (
    <Stack.Navigator
      initialRouteName="PatientTabs"
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="PatientTabs" component={Tabs} />
      {/* All other patient screens are added in later prompts. Each must be wrapped in withRoleGuard(_, 'patient'). */}
    </Stack.Navigator>
  );
}
```

```tsx
// src/navigation/PatientTabs.tsx
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { PatientTabParamList } from './types';
import { PatientHomeScreen } from '@/screens/patient/PatientHomeScreen';
// Placeholder imports for other tabs — agent should create minimal placeholder screens
// for PatientExercisesScreen, PatientMessagesScreen, PatientProgressScreen, PatientProfileScreen

const Tab = createBottomTabNavigator<PatientTabParamList>();

export function PatientTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        // Custom tab bar component will be implemented in a later prompt (Prompt 06: ClinicalDock)
        // For now, use the default tab bar with sensible label/icon
      }}
    >
      <Tab.Screen name="PatientHome" component={PatientHomeScreen} options={{ title: 'Home' }} />
      {/* Other tabs added later */}
    </Tab.Navigator>
  );
}
```

The custom tab bar (clinical dock) is deferred to Prompt 06. For now, use the default bottom tabs as scaffolding — confirms the navigation tree is correct before customizing visuals.

---

## 8. Physio stack and tabs

Same pattern as patient. `withRoleGuard(_, 'physio')` on every screen. Initial route `PhysioTabs`. Placeholder screen at minimum: `PhysioDashboardScreen`.

```tsx
// src/navigation/PhysioStack.tsx
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PhysioStackParamList } from './types';
import { PhysioTabs } from './PhysioTabs';
import { withRoleGuard } from './guards';

const Stack = createNativeStackNavigator<PhysioStackParamList>();
const Tabs = withRoleGuard(PhysioTabs, 'physio');

export function PhysioStack() {
  return (
    <Stack.Navigator initialRouteName="PhysioTabs" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="PhysioTabs" component={Tabs} />
    </Stack.Navigator>
  );
}
```

```tsx
// src/navigation/PhysioTabs.tsx — same shape as PatientTabs
```

---

## 9. Role guard HOC

```tsx
// src/navigation/guards.tsx
import React, { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Role } from '@/types/user';
import { NotAuthorizedScreen } from '@/screens/auth/NotAuthorizedScreen';

export function withRoleGuard<P extends object>(
  Component: React.ComponentType<P>,
  expectedRole: Role
) {
  const Guarded: React.FC<P> = (props) => {
    const { user, signOut } = useAuth();

    useEffect(() => {
      if (user && user.role !== expectedRole) {
        // This is a critical security situation: a user is somehow accessing
        // a screen for a role they don't have. Force sign-out.
        if (__DEV__) {
          console.error(
            `[SECURITY] Role mismatch: ${user.role} tried to access ${expectedRole} screen.`
          );
        }
        signOut();
      }
    }, [user, signOut]);

    if (!user) return null;
    if (user.role !== expectedRole) {
      return <NotAuthorizedScreen route={{ params: { reason: 'role_mismatch' } } as any} />;
    }
    return <Component {...props} />;
  };
  Guarded.displayName = `RoleGuarded(${Component.displayName || Component.name})`;
  return Guarded;
}
```

The guard does three things:
1. Renders nothing if no user (root navigator handles this case, but defense in depth)
2. Renders `NotAuthorizedScreen` if role mismatched
3. Forces sign-out if role mismatch detected (this should never happen under correct usage, so reaching this branch means something has gone deeply wrong — sign out and start over)

---

## 10. Placeholder screens

For each placeholder screen, create a minimal component:

```tsx
// src/screens/auth/RoleSelectionScreen.tsx (placeholder)
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from '@/components/primitives';
import { colors } from '@/theme';

export function RoleSelectionScreen() {
  return (
    <View style={styles.container}>
      <Text variant="screenTitle" color="inverse">Role Selection (placeholder)</Text>
      <Text variant="caption" color="inverse">Full implementation in Prompt 10+</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.navy900,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});
```

Repeat for: `PhysioSignInScreen`, `PatientCreateAccountScreen`, `PatientHomeScreen`, `PhysioDashboardScreen`, plus minimal placeholders for the other patient and physio tabs (5 each).

---

## 11. NotAuthorized screen

This is a real screen, not a placeholder:

```tsx
// src/screens/auth/NotAuthorizedScreen.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Button } from '@/components/primitives';
import { colors, spacing } from '@/theme';
import { useAuth } from '@/hooks/useAuth';
import { ShieldOff } from 'lucide-react-native';

export function NotAuthorizedScreen() {
  const { signOut } = useAuth();

  return (
    <View style={styles.container}>
      <ShieldOff size={48} color={colors.danger700} />
      <Text variant="screenTitle" align="center" style={{ marginTop: spacing.lg }}>
        Access not allowed
      </Text>
      <Text variant="caption" color="secondary" align="center" style={{ marginTop: spacing.sm, marginBottom: spacing.xl }}>
        You don't have permission to view this screen. Sign out and use the correct account.
      </Text>
      <Button label="Sign out" variant="primary" onPress={signOut} fullWidth />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.gray50,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
});
```

This screen is the safety net. If a user ever somehow lands on a screen for the wrong role (which should never happen in production), they see this screen with one path forward: sign out.

---

## 12. App entry point integration

The app's root component must render `RootNavigator` wrapped in providers:

```tsx
// App.tsx
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFontsLoaded } from '@/hooks/useFontsLoaded';
import { RootNavigator } from '@/navigation/RootNavigator';
import { ActivityIndicator, View } from 'react-native';
import { colors } from '@/theme';

export default function App() {
  const { loaded } = useFontsLoaded();

  if (!loaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.navy900 }}>
        <ActivityIndicator color={colors.brandGreen500} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <RootNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
```

If the project already has an App.tsx with logic, the agent should integrate carefully without removing existing functionality (analytics, error reporting, etc.).

---

## Acceptance criteria

- [ ] All files created at the paths above
- [ ] App boots and lands on `RoleSelection` placeholder
- [ ] Manually setting `useAuthStore.setState({ user: { role: 'patient', ... } })` from a debug REPL routes to PatientStack
- [ ] Manually setting `user: { role: 'physio', ... }` routes to PhysioStack
- [ ] Calling `signOut()` returns to AuthStack
- [ ] No type errors when consuming `useNavigation<NativeStackNavigationProp<PatientStackParamList>>()` from a patient screen
- [ ] No screen file imports both patient and physio components (lint check)
- [ ] `withRoleGuard` is applied to every screen in PatientStack and PhysioStack
- [ ] `NotAuthorizedScreen` renders correctly when forced
- [ ] All providers (`SafeAreaProvider`, `GestureHandlerRootView`) are at the app root

---

## Compliance verification (NDPA-relevant)

These tests must pass — write them as comments in `src/navigation/RootNavigator.tsx` or as actual tests if a test framework exists:

1. With `user.role = 'patient'`, the PhysioStack must not be in the React tree (use React DevTools or component query to verify)
2. With `user.role = 'physio'`, the PatientStack must not be in the React tree
3. With `user = null`, both PatientStack and PhysioStack must not be in the React tree
4. There is no React component that imports both a patient and a physio screen (grep verification)

---

## What NOT to do

- Do not create a single combined "App stack" with conditional routes. Two separate stacks is the architecture.
- Do not add a "switch role" affordance anywhere. Sign-out is the only way to change role.
- Do not store role in AsyncStorage separately from the user object.
- Do not allow deep links across roles. If a deep link arrives for a patient screen and the current user is a physio, the link must resolve to NotAuthorized and not navigate.
- Do not skip `withRoleGuard` on any screen "because the parent stack already enforces role." Defense in depth is the requirement.
- Do not import or reference any screen from the wrong role inside another role's screens. Even via dynamic imports.

---

## Verification

After completion, the following manual test should work:

1. Launch app → AuthStack renders (RoleSelection placeholder)
2. From a debug menu or REPL, set `useAuthStore.setState({ user: mockPatientUser, loading: false })`
3. Navigation transitions to PatientStack and PatientHome placeholder renders
4. Call `signOut()` → returns to RoleSelection
5. Set `useAuthStore.setState({ user: mockPhysioUser, loading: false })`
6. PhysioStack renders, PhysioDashboard placeholder shows

A misconfigured user (e.g., `{ role: 'patient' }` viewing a physio screen via a forced navigation) should land on NotAuthorizedScreen.
