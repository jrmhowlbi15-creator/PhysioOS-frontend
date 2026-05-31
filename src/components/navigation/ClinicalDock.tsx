import React from 'react'
import { View, Pressable, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BottomTabBarProps } from '@react-navigation/bottom-tabs'
import { Colors, Spacing } from '../../theme'
import { Text } from '../primitives'
import { useHaptics } from '../../hooks/useHaptics'

/**
 * Custom bottom tab bar representing the "Clinical Dock".
 * Role-agnostic; renders whatever routes the navigator provides.
 */
export const ClinicalDock: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets()
  const haptics = useHaptics()

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, Spacing.md) }]}>
      <View style={styles.row}>
        {state.routes.map((route, index) => {
          // If the route has href: null, we skip rendering it in the tab bar entirely
          const options = descriptors[route.key].options as any
          if (options.href === null) {
            return null
          }

          const isFocused = state.index === index
          const label = options.tabBarLabel ?? options.title ?? route.name
          const TabIcon = options.tabBarIcon as ((props: { color: string; size: number; focused: boolean }) => React.ReactNode) | undefined

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            })
            if (!isFocused && !event.defaultPrevented) {
              haptics.trigger('light')
              navigation.navigate(route.name, route.params)
            }
          }

          const onLongPress = () => {
            navigation.emit({ type: 'tabLongPress', target: route.key })
          }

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
                  { backgroundColor: isFocused ? Colors.p500 : 'transparent' },
                ]}
              />
              <View style={styles.tabContent}>
                {TabIcon ? (
                  <View>{TabIcon({ color: isFocused ? Colors.p700 : Colors.n600, size: 20, focused: isFocused })}</View>
                ) : null}
                <Text
                  variant="micro"
                  style={{
                    color: isFocused ? Colors.p700 : Colors.n600,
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
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.white,
    borderTopWidth: 0.5,
    borderTopColor: Colors.n200,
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
})
