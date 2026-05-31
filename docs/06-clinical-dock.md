# Prompt 06 — Clinical Dock tab bar

**Prerequisite:** Prompts 01–05 completed. Theme, primitives, navigation shell, and screen templates exist.

---

## Goal

Build the custom bottom tab bar (the "clinical dock") that replaces the default React Navigation tab bar. The dock uses the healthcare-flavored visual identity: full-width edge-to-edge, top-border accent on the active tab, always-visible labels, and proper gesture-area handling.

The dock is used in both `PatientTabs` and `PhysioTabs` — but the **tab definitions are role-specific**. The tab bar component itself is role-agnostic; it just renders whatever tabs are passed to it.

---

## Files to create

```
src/components/navigation/
  ClinicalDock.tsx          # the custom tab bar component
  TabBarIcon.tsx            # icon + optional badge wrapper
  index.ts
```

Plus modifications to:

```
src/navigation/PatientTabs.tsx   # wire the ClinicalDock with patient tabs
src/navigation/PhysioTabs.tsx    # wire the ClinicalDock with physio tabs
```

---

## Tab definitions

### Patient tabs (5 tabs)

| Tab | Icon (Lucide) | Active icon | Label | Notification source |
|-----|---------------|-------------|-------|---------------------|
| PatientHome | `Home` | `Home` (filled via stroke weight) | Home | none |
| PatientExercises | `Dumbbell` | `Dumbbell` | Exercises | none |
| PatientMessages | `MessageCircle` | `MessageCircle` | Messages | unread message count |
| PatientProgress | `Activity` | `Activity` | Progress | none |
| PatientProfile | `User` | `User` | Profile | onboarding incomplete = amber dot |

### Physio tabs (5 tabs)

| Tab | Icon (Lucide) | Label | Notification source |
|-----|---------------|-------|---------------------|
| PhysioDashboard | `LayoutDashboard` | Dashboard | red-flag patient count |
| PhysioPatients | `Users` | Patients | needs-review count |
| PhysioMessages | `MessageCircle` | Messages | unread message count |
| PhysioLibrary | `BookOpen` | Library | none |
| PhysioProfile | `User` | Profile | onboarding incomplete = amber dot |

Lucide icons must be imported from `lucide-react-native`. The same icon component is used for both active and inactive states; the visual difference comes from color (active = `brandGreen700`, inactive = `gray700`).

---

## 1. TabBarIcon component

```tsx
// src/components/navigation/TabBarIcon.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors } from '@/theme';
import { Text } from '@/components/primitives';

interface TabBarIconProps {
  icon: React.ComponentType<{ size: number; color: string }>;
  color: string;
  /**
   * Notification badge: a number shows the count, true shows a dot, false/undefined shows nothing.
   */
  badge?: number | true;
  badgeColor?: 'danger' | 'warning';
}

export const TabBarIcon: React.FC<TabBarIconProps> = ({ icon: Icon, color, badge, badgeColor = 'danger' }) => {
  const showCount = typeof badge === 'number' && badge > 0;
  const showDot = badge === true;
  const badgeBg = badgeColor === 'danger' ? colors.danger700 : '#FAC775';

  return (
    <View style={styles.container}>
      <Icon size={20} color={color} />
      {(showCount || showDot) && (
        <View style={[styles.badge, { backgroundColor: badgeBg }, showDot && styles.badgeDot]}>
          {showCount && (
            <Text variant="micro" style={styles.badgeText} accessibilityLabel={`${badge} notifications`}>
              {badge > 99 ? '99+' : String(badge)}
            </Text>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 14,
    height: 14,
    paddingHorizontal: 4,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDot: {
    minWidth: 8,
    height: 8,
    top: -2,
    right: -2,
    borderRadius: 4,
    paddingHorizontal: 0,
  },
  badgeText: {
    color: colors.white,
    fontSize: 9,
    fontWeight: '500',
    lineHeight: 11,
  },
});
```

---

## 2. ClinicalDock component

This is the actual bottom tab bar component. It receives the `BottomTabBarProps` from React Navigation and renders the custom design.

```tsx
// src/components/navigation/ClinicalDock.tsx
import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { colors, spacing } from '@/theme';
import { Text } from '@/components/primitives';
import { TabBarIcon } from './TabBarIcon';
import { useHaptics } from '@/hooks/useHaptics';

/**
 * Map of route name to icon and label.
 * The agent must populate this with the right icons for each role.
 * For patient tabs, use the patient icon set; for physio, use the physio set.
 * Since this component is shared, we look up icon/label from the route's `options`.
 */
export const ClinicalDock: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();
  const haptics = useHaptics();

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
      <View style={styles.row}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const label = options.tabBarLabel ?? options.title ?? route.name;
          const TabIcon = options.tabBarIcon as ((props: { color: string; size: number; focused: boolean }) => React.ReactNode) | undefined;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              haptics.trigger('light');
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({ type: 'tabLongPress', target: route.key });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={`${label}${isFocused ? ', selected' : ''}`}
              testID={options.tabBarTestID}
              onPress={onPress}
              onLongPress={onLongPress}
              style={styles.tab}
            >
              <View
                style={[
                  styles.tabAccent,
                  { backgroundColor: isFocused ? colors.brandGreen500 : 'transparent' },
                ]}
              />
              <View style={styles.tabContent}>
                {TabIcon ? (
                  <View>{TabIcon({ color: isFocused ? colors.brandGreen700 : colors.gray700, size: 20, focused: isFocused })}</View>
                ) : null}
                <Text
                  variant="micro"
                  style={{
                    color: isFocused ? colors.brandGreen700 : colors.gray700,
                    marginTop: 4,
                    fontWeight: isFocused ? '500' : '400',
                    letterSpacing: 0.3,
                  }}
                  numberOfLines={1}
                >
                  {typeof label === 'string' ? label : ''}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.white,
    borderTopWidth: 0.5,
    borderTopColor: colors.gray200,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    height: 64,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  tabAccent: {
    width: '100%',
    height: 3,
  },
  tabContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 3,
  },
});
```

**Key design points:**
- **Edge-to-edge bottom:** full width, no horizontal margin
- **Bottom safe area:** `paddingBottom: Math.max(insets.bottom, spacing.md)` ensures the gesture pill area is inside the dock, not below it
- **3px top accent on active tab:** the green bar at the top is the "clinical file tab" visual cue
- **Inactive tabs have transparent 3px accent** so nothing shifts when the active tab changes
- **Labels always visible** at all states
- **Light haptic on tab switch** (skipped if tapping the already-active tab)

---

## 3. Re-exports

```ts
// src/components/navigation/index.ts
export { ClinicalDock } from './ClinicalDock';
export { TabBarIcon } from './TabBarIcon';
```

---

## 4. Wire up PatientTabs

```tsx
// src/navigation/PatientTabs.tsx
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Home, Dumbbell, MessageCircle, Activity, User } from 'lucide-react-native';
import { PatientTabParamList } from './types';
import { ClinicalDock } from '@/components/navigation';
import { TabBarIcon } from '@/components/navigation/TabBarIcon';
import { PatientHomeScreen } from '@/screens/patient/PatientHomeScreen';
import { PatientExercisesScreen } from '@/screens/patient/PatientExercisesScreen';
import { PatientMessagesScreen } from '@/screens/patient/PatientMessagesScreen';
import { PatientProgressScreen } from '@/screens/patient/PatientProgressScreen';
import { PatientProfileScreen } from '@/screens/patient/PatientProfileScreen';

const Tab = createBottomTabNavigator<PatientTabParamList>();

export function PatientTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <ClinicalDock {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen
        name="PatientHome"
        component={PatientHomeScreen}
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <TabBarIcon icon={Home} color={color} />,
        }}
      />
      <Tab.Screen
        name="PatientExercises"
        component={PatientExercisesScreen}
        options={{
          title: 'Exercises',
          tabBarIcon: ({ color }) => <TabBarIcon icon={Dumbbell} color={color} />,
        }}
      />
      <Tab.Screen
        name="PatientMessages"
        component={PatientMessagesScreen}
        options={{
          title: 'Messages',
          tabBarIcon: ({ color }) => <TabBarIcon icon={MessageCircle} color={color} /* badge from store */ />,
        }}
      />
      <Tab.Screen
        name="PatientProgress"
        component={PatientProgressScreen}
        options={{
          title: 'Progress',
          tabBarIcon: ({ color }) => <TabBarIcon icon={Activity} color={color} />,
        }}
      />
      <Tab.Screen
        name="PatientProfile"
        component={PatientProfileScreen}
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => <TabBarIcon icon={User} color={color} /* badge from store if onboarding incomplete */ />,
        }}
      />
    </Tab.Navigator>
  );
}
```

If `PatientExercisesScreen`, `PatientMessagesScreen`, `PatientProgressScreen`, `PatientProfileScreen` don't exist as placeholders yet, create them as minimal placeholders following the same pattern as `PatientHomeScreen` from Prompt 04.

---

## 5. Wire up PhysioTabs

```tsx
// src/navigation/PhysioTabs.tsx
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { LayoutDashboard, Users, MessageCircle, BookOpen, User } from 'lucide-react-native';
import { PhysioTabParamList } from './types';
import { ClinicalDock } from '@/components/navigation';
import { TabBarIcon } from '@/components/navigation/TabBarIcon';
import { PhysioDashboardScreen } from '@/screens/physio/PhysioDashboardScreen';
import { PhysioPatientsScreen } from '@/screens/physio/PhysioPatientsScreen';
import { PhysioMessagesScreen } from '@/screens/physio/PhysioMessagesScreen';
import { PhysioLibraryScreen } from '@/screens/physio/PhysioLibraryScreen';
import { PhysioProfileScreen } from '@/screens/physio/PhysioProfileScreen';

const Tab = createBottomTabNavigator<PhysioTabParamList>();

export function PhysioTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <ClinicalDock {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen
        name="PhysioDashboard"
        component={PhysioDashboardScreen}
        options={{ title: 'Dashboard', tabBarIcon: ({ color }) => <TabBarIcon icon={LayoutDashboard} color={color} /> }}
      />
      <Tab.Screen
        name="PhysioPatients"
        component={PhysioPatientsScreen}
        options={{ title: 'Patients', tabBarIcon: ({ color }) => <TabBarIcon icon={Users} color={color} /> }}
      />
      <Tab.Screen
        name="PhysioMessages"
        component={PhysioMessagesScreen}
        options={{ title: 'Messages', tabBarIcon: ({ color }) => <TabBarIcon icon={MessageCircle} color={color} /> }}
      />
      <Tab.Screen
        name="PhysioLibrary"
        component={PhysioLibraryScreen}
        options={{ title: 'Library', tabBarIcon: ({ color }) => <TabBarIcon icon={BookOpen} color={color} /> }}
      />
      <Tab.Screen
        name="PhysioProfile"
        component={PhysioProfileScreen}
        options={{ title: 'Profile', tabBarIcon: ({ color }) => <TabBarIcon icon={User} color={color} /> }}
      />
    </Tab.Navigator>
  );
}
```

Create placeholder screen files for any that don't exist yet.

---

## Acceptance criteria

- [ ] `ClinicalDock` renders correctly on iOS and Android
- [ ] Active tab shows green top accent (3px brandGreen500)
- [ ] Inactive tabs show transparent top accent (no height shift)
- [ ] Active tab icon and label are `brandGreen700`
- [ ] Inactive tab icon and label are `gray700`
- [ ] Labels always visible (no hiding on inactive)
- [ ] Bottom safe area is respected — gesture pill on Android sits below tabs without overlapping
- [ ] Tab switching triggers a light haptic on tap (skipped when re-tapping active tab)
- [ ] Badge system works (number, dot, and danger/warning variants)
- [ ] No empty squares or broken icons (the original issue)
- [ ] Long-press on tab fires the `tabLongPress` event (used later for "scroll to top" behaviors)
- [ ] Five patient tabs render correctly: Home, Exercises, Messages, Progress, Profile
- [ ] Five physio tabs render correctly: Dashboard, Patients, Messages, Library, Profile

---

## Visual verification

After this prompt, the bottom of the screen should look exactly like the design preview from the "clinical dock" mockup:

1. Full-width white tab bar with thin gray top border
2. 3px green accent bar at the top of the currently active tab
3. Icons centered, labels below
4. Bottom edge extends past the gesture pill area
5. No empty rectangles or missing icons

This fixes the broken tab bar issue from the Android screenshot.

---

## What NOT to do

- Do not use `tabBarShowLabel: false` — labels are part of the design
- Do not center-float the tab bar like the "floating pill" variant — we chose the clinical dock direction
- Do not add iconSize variations between active/inactive — both are 20px
- Do not animate the active accent (no slide animation) — for now, instant switch. Animation can be added later.
- Do not allow more than 5 tabs per role — the 5-tab layout is the brand standard
- Do not put role-specific logic inside `ClinicalDock` itself — it's role-agnostic and just renders whatever React Navigation gives it
