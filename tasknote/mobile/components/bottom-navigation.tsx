import { type ComponentProps } from 'react';
import { Keyboard, Pressable, View } from 'react-native';
import { Tabs, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../hooks/use-app';
import { hapticImpact, hapticSelection } from '../services/haptics';
import { elevationStyle, navigationStyle, radius, spacing, useLayout } from '../theme/tokens';
import { AppIcon, type AppIconName } from './app-icon';
import { Txt } from './ui';

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
const destinations: { name: string; label: string; icon: AppIconName; selected: AppIconName }[] = [
  { name: 'index', label: 'Home', icon: 'home', selected: 'homeFill' },
  { name: 'tasks', label: 'Tasks', icon: 'tasks', selected: 'tasksFill' },
  { name: 'notes', label: 'Notes', icon: 'notes', selected: 'notesFill' },
  { name: 'calendar', label: 'Calendar', icon: 'calendar', selected: 'calendarFill' },
];

export function BottomNavigation({ state, emitter, navigateToTab }: Props) {
  const { colors: c, isDark } = useApp();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const current = state.routes[state.index]?.name;
  const createAction =
    current === 'tasks'
      ? { path: '/task/new' as const, label: 'New task', hint: 'Open the new task form.' }
      : current === 'notes'
        ? { path: '/note/new' as const, label: 'New note', hint: 'Open the new note form.' }
        : { path: '/create' as const, label: 'Create task or note', hint: 'Choose to add a task or a note.' };
  const add = (
    <View key="add" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={createAction.label}
        accessibilityHint={createAction.hint}
        onPress={() => {
          Keyboard.dismiss();
          hapticImpact();
          router.push(createAction.path);
        }}
        style={({ pressed }) => ({
          width: navigationStyle.addSize,
          height: navigationStyle.addSize,
          borderRadius: radius.pill,
          backgroundColor: c.sage,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <AppIcon
          name="add"
          size={navigationStyle.addIconSize}
          color={c.sageText}
          weight="semibold"
        />
      </Pressable>
    </View>
  );
  return (
    <>
      <View
        style={{
          backgroundColor: c.bg,
          paddingHorizontal: layout.horizontalPadding,
          paddingTop: spacing.sm,
          paddingBottom: Math.max(insets.bottom, spacing.md),
        }}
      >
        <View
          testID="bottom-navigation"
          style={[
            {
              backgroundColor: c.elevated,
              borderRadius: navigationStyle.radius,
              borderCurve: 'continuous',
              padding: spacing.sm,
              flexDirection: 'row',
              alignItems: 'center',
              minHeight: navigationStyle.height,
              width: '100%',
              maxWidth: navigationStyle.maxWidth,
              alignSelf: 'center',
            },
            elevationStyle(2, isDark),
          ]}
        >
          {destinations.flatMap((item, index) => {
            const route = state.routes.find((r) => r.name === item.name);
            if (!route) return [];
            const selected = current === item.name;
            const tab = (
              <Pressable
                key={item.name}
                accessibilityRole="tab"
                accessibilityLabel={item.label}
                accessibilityState={{ selected }}
                onPress={() => {
                  hapticSelection();
                  const event = emitter.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!selected && !event.defaultPrevented) navigateToTab(route.key);
                }}
                onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
                style={({ pressed }) => ({
                  flex: 1,
                  minWidth: 0,
                  minHeight: navigationStyle.itemHeight,
                  paddingVertical: spacing.xs,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: spacing.xs,
                  borderRadius: radius.md,
                  backgroundColor: selected ? c.blueSoft : 'transparent',
                  opacity: pressed ? 0.65 : 1,
                })}
              >
                <AppIcon
                  name={selected ? item.selected : item.icon}
                  size={navigationStyle.iconSize}
                  color={selected ? c.blueText : c.muted}
                  weight={selected ? 'semibold' : 'regular'}
                />
                <Txt
                  size={layout.compact ? 10 : 11}
                  weight={selected ? '700' : '500'}
                  color={selected ? c.blueText : c.muted}
                  style={{ textAlign: 'center', flexShrink: 0 }}
                >
                  {item.label}
                </Txt>
              </Pressable>
            );
            return index === 2 ? [add, tab] : [tab];
          })}
        </View>
      </View>
    </>
  );
}
