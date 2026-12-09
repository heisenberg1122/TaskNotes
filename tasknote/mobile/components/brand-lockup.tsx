import { View } from 'react-native';
import { useApp } from '../hooks/use-app';
import { radius, spacing, stationeryStyle } from '../theme/tokens';
import { AppIcon } from './app-icon';
import { Txt } from './ui';
export function BrandLockup() {
  const { colors: c } = useApp();
  return (
    <View
      accessibilityLabel="TaskNote"
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
    >
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={{ width: stationeryStyle.width, height: stationeryStyle.height }}
      >
        <View
          style={{
            position: 'absolute',
            width: stationeryStyle.paperWidth,
            height: stationeryStyle.paperHeight,
            backgroundColor: c.lavender,
            borderRadius: radius.sm,
            right: 0,
            top: spacing.xs,
            transform: [{ rotate: '9deg' }],
          }}
        />
        <View
          style={{
            width: stationeryStyle.paperWidth,
            height: stationeryStyle.paperHeight,
            backgroundColor: c.sage,
            borderRadius: radius.sm,
            padding: spacing.sm,
            justifyContent: 'space-between',
            transform: [{ rotate: '-8deg' }],
          }}
        >
          <View style={{ height: 2, width: '80%', backgroundColor: c.sageText, borderRadius: 1 }} />
          <AppIcon name="check" size={14} color={c.sageText} weight="bold" />
        </View>
      </View>
      <View>
        <Txt size={19} weight="700" color={c.ink}>
          TaskNote
        </Txt>
        <Txt size={9} weight="600" color={c.muted} style={{ letterSpacing: 1.2 }}>
          PLAN / WRITE / GROW
        </Txt>
      </View>
    </View>
  );
}
