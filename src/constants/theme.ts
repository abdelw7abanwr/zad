export type ThemePreference = 'system' | 'light' | 'dark';

export interface ZadTheme {
  isDark: boolean;
  headerBg: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  glassFill: string;
  glassFillStrong: string;
  glassFillSubtle: string;
  glassBorder: string;
  glassHighlight: string;
  primary: string;
  primarySoft: string;
  primaryGlow: string;
  gold: string;
  goldSoft: string;
  danger: string;
  dangerSoft: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textOnPrimary: string;
  shadowColor: string;
}

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const Radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

// Exact Andalusian Royal Emerald & Brushed Antique Gold palette matching zad-banner.png & icon.png
export const ZadColors: Record<'light' | 'dark', ZadTheme> = {
  light: {
    isDark: false,
    headerBg: '#0B4639',
    background: '#F8F5EC',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceMuted: '#EFECE2',
    border: '#E2DCCB',
    borderStrong: '#CEC6B0',
    glassFill: 'rgba(255, 255, 255, 0.88)',
    glassFillStrong: 'rgba(255, 255, 255, 0.96)',
    glassFillSubtle: 'rgba(248, 245, 236, 0.88)',
    glassBorder: 'rgba(11, 70, 57, 0.14)',
    glassHighlight: 'rgba(255, 255, 255, 0.92)',
    primary: '#0B4639',
    primarySoft: 'rgba(11, 70, 57, 0.11)',
    primaryGlow: 'rgba(11, 70, 57, 0.15)',
    gold: '#B8923E',
    goldSoft: 'rgba(184, 146, 62, 0.14)',
    danger: '#B42318',
    dangerSoft: 'rgba(180, 35, 24, 0.10)',
    textPrimary: '#10211D',
    textSecondary: '#475D57',
    textMuted: '#6A7F79',
    textOnPrimary: '#FAF7EE',
    shadowColor: '#07241D',
  },
  dark: {
    isDark: true,
    headerBg: '#072D25',
    background: '#071411',
    surface: '#0E201C',
    surfaceElevated: '#132A25',
    surfaceMuted: '#152B26',
    border: '#1E3C35',
    borderStrong: '#2A5047',
    glassFill: 'rgba(14, 32, 28, 0.88)',
    glassFillStrong: 'rgba(18, 40, 35, 0.96)',
    glassFillSubtle: 'rgba(14, 32, 28, 0.80)',
    glassBorder: 'rgba(222, 192, 116, 0.16)',
    glassHighlight: 'rgba(255, 255, 255, 0.12)',
    primary: '#2FA889',
    primarySoft: 'rgba(47, 168, 137, 0.16)',
    primaryGlow: 'rgba(47, 168, 137, 0.22)',
    gold: '#DEC074',
    goldSoft: 'rgba(222, 192, 116, 0.16)',
    danger: '#F06A6A',
    dangerSoft: 'rgba(240, 106, 106, 0.14)',
    textPrimary: '#F3F4EE',
    textSecondary: '#B2C5BF',
    textMuted: '#829A93',
    textOnPrimary: '#061B16',
    shadowColor: '#000000',
  },
};
