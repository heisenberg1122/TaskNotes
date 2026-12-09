import { ScrollView, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../hooks/use-app';
import { AppIcon } from '../components/app-icon';
import { Txt } from '../components/ui';
import { hapticSelection } from '../services/haptics';
import { radius, spacing, useLayout } from '../theme/tokens';

export default function Create() {
  const { colors: c } = useApp();
  const layout = useLayout();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        padding: layout.horizontalPadding,
        paddingBottom: Math.max(insets.bottom, spacing.xl),
        gap: spacing.lg,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing.sm,
        }}
      >
        <View style={{ flex: 1 }}>
          <Txt size={23} weight="700">
            Make something happen
          </Txt>
          <Txt size={14} muted>
            A little plan or a fresh idea?
          </Txt>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close create menu"
          onPress={() => router.back()}
          style={{
            minHeight: layout.minTouchTarget,
            minWidth: layout.minTouchTarget,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppIcon name="close" size={20} color={c.muted} />
        </Pressable>
      </View>
      {[
        {
          title: 'Add task',
          subtitle: 'Plan your next step',
          icon: 'tasks' as const,
          path: '/task/new' as const,
          bg: c.sageSoft,
          ink: c.sageText,
        },
        {
          title: 'Add note',
          subtitle: 'Save a thought for later',
          icon: 'notes' as const,
          path: '/note/new' as const,
          bg: c.oatSoft,
          ink: c.oatText,
        },
      ].map((item) => (
        <Pressable
          key={item.title}
          accessibilityRole="button"
          accessibilityLabel={item.title}
          onPress={() => {
            hapticSelection();
            router.replace(item.path);
          }}
          style={({ pressed }) => ({
            minHeight: 76,
            padding: spacing.lg,
            borderRadius: radius.lg,
            borderCurve: 'continuous',
            backgroundColor: item.bg,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.lg,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <AppIcon name={item.icon} size={25} color={item.ink} />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Txt size={17} weight="700" color={item.ink}>
              {item.title}
            </Txt>
            <Txt size={13} color={item.ink}>
              {item.subtitle}
            </Txt>
          </View>
          <AppIcon name="chevronRight" size={18} color={item.ink} />
        </Pressable>
      ))}
    </ScrollView>
  );
}
