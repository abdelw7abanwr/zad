export type ThemePreference = 'system' | 'light' | 'dark';

export interface ZadTheme {
  isDark: boolean;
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

export const ZadColors: Record<'light' | 'dark', ZadTheme> = {
  light: {
    isDark: false,
    background: '#F6F5F1',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceMuted: '#EFECE5',
    border: '#E4E0D7',
    borderStrong: '#D3CEC2',
    glassFill: 'rgba(255, 255, 255, 0.86)',
    glassFillStrong: 'rgba(255, 255, 255, 0.94)',
    glassFillSubtle: 'rgba(246, 245, 241, 0.84)',
    glassBorder: 'rgba(20, 28, 25, 0.09)',
    glassHighlight: 'rgba(255, 255, 255, 0.9)',
    primary: '#0E5A47',
    primarySoft: 'rgba(14, 90, 71, 0.10)',
    primaryGlow: 'rgba(14, 90, 71, 0.12)',
    gold: '#9B752E',
    goldSoft: 'rgba(155, 117, 46, 0.12)',
    danger: '#B42318',
    dangerSoft: 'rgba(180, 35, 24, 0.10)',
    textPrimary: '#141B18',
    textSecondary: '#4B5753',
    textMuted: '#6B7773',
    textOnPrimary: '#FFFFFF',
    shadowColor: '#141B18',
  },
  dark: {
    isDark: true,
    background: '#0C1112',
    surface: '#141B1D',
    surfaceElevated: '#1A2326',
    surfaceMuted: '#1E282B',
    border: '#253134',
    borderStrong: '#334246',
    glassFill: 'rgba(20, 27, 29, 0.86)',
    glassFillStrong: 'rgba(24, 32, 35, 0.94)',
    glassFillSubtle: 'rgba(20, 27, 29, 0.78)',
    glassBorder: 'rgba(255, 255, 255, 0.10)',
    glassHighlight: 'rgba(255, 255, 255, 0.14)',
    primary: '#2EA382',
    primarySoft: 'rgba(46, 163, 130, 0.15)',
    primaryGlow: 'rgba(46, 163, 130, 0.18)',
    gold: '#D4B06A',
    goldSoft: 'rgba(212, 176, 106, 0.15)',
    danger: '#F06A6A',
    dangerSoft: 'rgba(240, 106, 106, 0.14)',
    textPrimary: '#F2F5F4',
    textSecondary: '#B3C0BC',
    textMuted: '#889792',
    textOnPrimary: '#071411',
    shadowColor: '#000000',
  },
};
