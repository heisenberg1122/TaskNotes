import {
  Platform,
  StyleSheet,
  useWindowDimensions,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import type { Note, Priority } from '../types';

export const light = {
  // White-First Editorial (~80% Pure White & Cloud Grey neutral surfaces)
  bg: '#FFFFFF',
  surface: '#F5F6F8',
  elevated: '#FFFFFF',
  ink: '#222B45',
  primary: '#222B45',
  onPrimary: '#FFFFFF',
  text: '#222B45',
  muted: '#687184', // WCAG AA verified: 4.90:1 on #FFFFFF, 4.53:1 on #F5F6F8
  border: '#E9ECF2',
  soft: '#F5F6F8',
  authHeader: '#243247',
  authHeaderText: '#FFFFFF',
  authHeaderMuted: '#D0D8E3',
  authHeaderIcon: '#34465D',

  // Purposeful ~20% Editorial Accents (WCAG AA/AAA foregrounds)
  sage: '#B9DCC5',
  sageSoft: '#EAF5EE',
  sageText: '#1F5137',
  lavender: '#E2DCF5',
  lavenderSoft: '#F3F0FC',
  lavenderText: '#443578',
  oat: '#F4E4C8',
  oatSoft: '#FAF2E4',
  oatText: '#6A4916',
  blue: '#D8E7F5',
  blueSoft: '#EEF5FC',
  blueText: '#1F4E7A',

  // Semantic feedback
  accent: '#D8E7F5',
  success: '#1F5137',
  successSoft: '#EAF5EE',
  warning: '#8A4F08',
  warningSoft: '#FAF2E4',
  danger: '#B83232',
  dangerSoft: '#FCEAEA',
};

export const dark: typeof light = {
  // Independently designed accessible Dark Appearance (WCAG AA-AAA validated)
  bg: '#11141B',
  surface: '#191E28',
  elevated: '#222836',
  ink: '#F3F5F8',
  primary: '#D8E7F5',
  onPrimary: '#11141B',
  text: '#F3F5F8',
  muted: '#9BA4B5',
  border: '#2A303E',
  soft: '#1F2533',
  authHeader: '#1B2638',
  authHeaderText: '#F3F5F8',
  authHeaderMuted: '#BDC9DA',
  authHeaderIcon: '#30435C',

  sage: '#1E3529',
  sageSoft: '#17271F',
  sageText: '#8CC8A3',
  lavender: '#28233E',
  lavenderSoft: '#1E1B2F',
  lavenderText: '#C5B9F2',
  oat: '#332A1B',
  oatSoft: '#272015',
  oatText: '#E8CFA2',
  blue: '#1C2C3D',
  blueSoft: '#162230',
  blueText: '#9CC7F0',

  accent: '#9CC7F0',
  success: '#8CC8A3',
  successSoft: '#1E3529',
  warning: '#E8CFA2',
  warningSoft: '#332A1B',
  danger: '#F87171',
  dangerSoft: '#341D20',
};

export type ThemeColors = typeof light;

export const notePalette: Record<
  'light' | 'dark',
  Record<Note['color'], { bg: string; soft: string; border: string; accent: string; label: string }>
> = {
  light: {
    sand: {
      bg: '#F4E4C8',
      soft: '#FAF2E4',
      border: '#EAD8B7',
      accent: '#6A4916',
      label: 'Warm Oat',
    },
    blue: {
      bg: '#D8E7F5',
      soft: '#EEF5FC',
      border: '#C6DCEF',
      accent: '#1F4E7A',
      label: 'Powder Blue',
    },
    mint: {
      bg: '#B9DCC5',
      soft: '#EAF5EE',
      border: '#A7D2B6',
      accent: '#1F5137',
      label: 'Soft Sage',
    },
    lavender: {
      bg: '#E2DCF5',
      soft: '#F3F0FC',
      border: '#D3CBEF',
      accent: '#443578',
      label: 'Muted Lavender',
    },
    rose: {
      bg: '#F5DFE6',
      soft: '#FCF2F5',
      border: '#EAD0D9',
      accent: '#7A2843',
      label: 'Soft Blush',
    },
  },
  dark: {
    sand: {
      bg: '#332A1B',
      soft: '#272015',
      border: '#4A3C26',
      accent: '#E8CFA2',
      label: 'Warm Oat',
    },
    blue: {
      bg: '#1C2C3D',
      soft: '#162230',
      border: '#2A4059',
      accent: '#9CC7F0',
      label: 'Powder Blue',
    },
    mint: {
      bg: '#1E3529',
      soft: '#17271F',
      border: '#2B4C3B',
      accent: '#8CC8A3',
      label: 'Soft Sage',
    },
    lavender: {
      bg: '#28233E',
      soft: '#1E1B2F',
      border: '#3A3359',
      accent: '#C5B9F2',
      label: 'Muted Lavender',
    },
    rose: {
      bg: '#362029',
      soft: '#281820',
      border: '#4F2F3C',
      accent: '#F2B2C6',
      label: 'Soft Blush',
    },
  },
};

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

export const typography = {
  display: {
    fontFamily: fonts.bold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.75,
  },
  pageTitle: {
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.55,
  },
  sectionTitle: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  cardTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 21,
    letterSpacing: -0.15,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  caption: {
    fontFamily: fonts.medium,
    fontSize: 12,
    lineHeight: 17,
  },
  eyebrow: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.9,
  },
};

export const authStyle = {
  maxWidth: 560,
  horizontalPadding: 26,
  cardRadius: 34,
  fieldHeight: 52,
  buttonHeight: 54,
  buttonRadius: 16,
  logoSize: 36,
  logoRadius: 12,
  hero: { fontFamily: fonts.semibold, fontSize: 36, lineHeight: 41, letterSpacing: -1.7 },
  heroCompact: { fontFamily: fonts.semibold, fontSize: 32, lineHeight: 37, letterSpacing: -1.3 },
  title: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 29, letterSpacing: -0.65 },
  code: {
    fontFamily: fonts.medium,
    fontSize: 27,
    letterSpacing: 10,
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
  },
} as const;

export const navigationStyle = {
  height: 80,
  itemHeight: 60,
  addSize: 54,
  addIconSize: 28,
  iconSize: 23,
  radius: 28,
  maxWidth: 540,
} as const;
export const stationeryStyle = { width: 39, height: 42, paperWidth: 30, paperHeight: 36 } as const;

/**
 * 4-Level Premium Elevation System (React Native 0.88 native boxShadow + subtle border clarity).
 * Level 0: Pure canvas (no elevation).
 * Level 1: Subtle surface (4% opacity, 2px offset, 8px blur) — selected editorial surfaces.
 * Level 2: Raised interactive surface (7.5% opacity, 6px offset, 18px blur) — calendar, note cards.
 * Level 3: Floating interactive surface (12% opacity, 10px offset, 28px blur) — sheets, raised controls.
 */
export function elevationStyle(level: 0 | 1 | 2 | 3, isDark: boolean): ViewStyle {
  if (level === 0) return {};
  if (isDark) {
    const alphas = { 1: 0.24, 2: 0.36, 3: 0.48 } as const;
    const offsets = { 1: 2, 2: 6, 3: 10 } as const;
    const blurs = { 1: 10, 2: 18, 3: 28 } as const;
    return {
      boxShadow: `0px ${offsets[level]}px ${blurs[level]}px rgba(0, 0, 0, ${alphas[level]})`,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: level >= 2 ? '#343B4D' : '#2A303E',
    };
  }
  if (level === 1) {
    return {
      boxShadow: '0px 2px 10px rgba(34, 43, 69, 0.045)',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: 'rgba(34, 43, 69, 0.06)',
    };
  }
  if (level === 2) {
    return {
      boxShadow: '0px 6px 18px rgba(34, 43, 69, 0.075)',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: 'rgba(34, 43, 69, 0.055)',
    };
  }
  return {
    boxShadow: '0px 10px 28px rgba(34, 43, 69, 0.12)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(34, 43, 69, 0.06)',
  };
}

export function editorialShadow(isDark: boolean): ViewStyle {
  return elevationStyle(2, isDark);
}

export function priorityStyle(priority: Priority, colors: ThemeColors) {
  if (priority === 'HIGH')
    return { fg: colors.danger, bg: colors.dangerSoft, label: 'High', short: 'High' };
  if (priority === 'MEDIUM')
    return { fg: colors.warning, bg: colors.warningSoft, label: 'Medium', short: 'Med' };
  return { fg: colors.muted, bg: colors.surface, label: 'Low', short: 'Low' };
}

export function useLayout() {
  const { width, height, fontScale } = useWindowDimensions();
  const compact = width < 360;
  const expanded = width >= 600;
  const largeText = fontScale >= 1.3;
  return {
    width,
    height,
    fontScale,
    compact,
    expanded,
    largeText,
    horizontalPadding: compact ? 16 : expanded ? 28 : 20,
    maxContentWidth: expanded ? 680 : undefined,
    noteColumns: !compact && !largeText ? 2 : 1,
    minTouchTarget: Platform.OS === 'android' ? 48 : 44,
  };
}
