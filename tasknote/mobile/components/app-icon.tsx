import React from 'react';
import { Platform } from 'react-native';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

type MaterialName = React.ComponentProps<typeof MaterialIcons>['name'];

const ICON_MAP = {
  home: { sf: 'house', md: 'home' },
  homeFill: { sf: 'house.fill', md: 'home' },
  tasks: { sf: 'checkmark.circle', md: 'check-circle-outline' },
  tasksFill: { sf: 'checkmark.circle.fill', md: 'check-circle' },
  notes: { sf: 'doc.text', md: 'description' },
  notesFill: { sf: 'doc.text.fill', md: 'description' },
  calendar: { sf: 'calendar', md: 'calendar-today' },
  calendarFill: { sf: 'calendar', md: 'event' },
  profile: { sf: 'person', md: 'person-outline' },
  profileFill: { sf: 'person.fill', md: 'person' },
  add: { sf: 'plus', md: 'add' },
  search: { sf: 'magnifyingglass', md: 'search' },
  close: { sf: 'xmark', md: 'close' },
  closeCircle: { sf: 'xmark.circle.fill', md: 'cancel' },
  chevronLeft: { sf: 'chevron.left', md: 'chevron-left' },
  chevronRight: { sf: 'chevron.right', md: 'chevron-right' },
  check: { sf: 'checkmark', md: 'check' },
  checkCircle: { sf: 'checkmark.circle.fill', md: 'check-circle' },
  circle: { sf: 'circle', md: 'radio-button-unchecked' },
  pin: { sf: 'pin', md: 'push-pin' },
  pinFill: { sf: 'pin.fill', md: 'push-pin' },
  link: { sf: 'link', md: 'link' },
  bell: { sf: 'bell', md: 'notifications-none' },
  filter: { sf: 'slider.horizontal.3', md: 'tune' },
  grid: { sf: 'square.grid.2x2', md: 'grid-view' },
  list: { sf: 'list.bullet', md: 'view-list' },
  edit: { sf: 'pencil', md: 'edit' },
  trash: { sf: 'trash', md: 'delete-outline' },
  refresh: { sf: 'arrow.clockwise', md: 'refresh' },
  alert: { sf: 'exclamationmark.circle', md: 'error-outline' },
  flag: { sf: 'flag.fill', md: 'flag' },
  cloudDone: { sf: 'checkmark.icloud', md: 'cloud-done' },
  cloudOff: { sf: 'exclamationmark.icloud', md: 'cloud-off' },
  device: { sf: 'iphone', md: 'smartphone' },
  palette: { sf: 'paintbrush', md: 'palette' },
  logout: { sf: 'rectangle.portrait.and.arrow.right', md: 'logout' },
  eye: { sf: 'eye', md: 'visibility' },
  eyeOff: { sf: 'eye.slash', md: 'visibility-off' },
  mail: { sf: 'envelope', md: 'mail-outline' },
  lock: { sf: 'lock', md: 'lock-outline' },
  shield: { sf: 'checkmark.shield', md: 'verified-user' },
  key: { sf: 'key', md: 'vpn-key' },
  sparkles: { sf: 'sparkles', md: 'auto-awesome' },
} as const satisfies Record<string, { sf: SFSymbol; md: MaterialName }>;

export type AppIconName = keyof typeof ICON_MAP;

export function AppIcon({
  name,
  size = 20,
  color,
  weight = 'medium',
}: {
  name: AppIconName;
  size?: number;
  color: string;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
}) {
  const entry = ICON_MAP[name];
  if (Platform.OS === 'ios') {
    return (
      <SymbolView
        name={entry.sf}
        tintColor={color}
        weight={weight}
        resizeMode="scaleAspectFit"
        style={{ width: size, height: size }}
      />
    );
  }
  return <MaterialIcons name={entry.md} size={size} color={color} />;
}
