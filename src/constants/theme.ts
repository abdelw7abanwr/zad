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

export const ZadColors: Record<'light' | 'dark', ZadTheme> = {
  light: {
    isDark: false,
    headerBg: '#3E6F29',
    background: '#FAF6EA',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceMuted: '#F2ECDC',
    border: '#E4DCC8',
    borderStrong: '#D2C7AE',
    glassFill: 'rgba(255, 255, 255, 0.88)',
    glassFillStrong: 'rgba(255, 255, 255, 0.95)',
    glassFillSubtle: 'rgba(250, 246, 234, 0.88)',
    glassBorder: 'rgba(62, 111, 41, 0.14)',
    glassHighlight: 'rgba(255, 255, 255, 0.92)',
    primary: '#3E6F29',
    primarySoft: 'rgba(62, 111, 41, 0.12)',
    primaryGlow: 'rgba(62, 111, 41, 0.15)',
    gold: '#B5841B',
    goldSoft: 'rgba(181, 132, 27, 0.14)',
    danger: '#B42318',
    dangerSoft: 'rgba(180, 35, 24, 0.10)',
    textPrimary: '#1A2118',
    textSecondary: '#4E5B4B',
    textMuted: '#6F7C6C',
    textOnPrimary: '#FFFFFF',
    shadowColor: '#1A2118',
  },
  dark: {
    isDark: true,
    headerBg: '#162C19',
    background: '#101511',
    surface: '#171F19',
    surfaceElevated: '#1D271F',
    surfaceMuted: '#202A22',
    border: '#2A372D',
    borderStrong: '#38483B',
    glassFill: 'rgba(23, 31, 25, 0.88)',
    glassFillStrong: 'rgba(28, 38, 30, 0.95)',
    glassFillSubtle: 'rgba(23, 31, 25, 0.80)',
    glassBorder: 'rgba(255, 255, 255, 0.10)',
    glassHighlight: 'rgba(255, 255, 255, 0.14)',
    primary: '#68A850',
    primarySoft: 'rgba(104, 168, 80, 0.16)',
    primaryGlow: 'rgba(104, 168, 80, 0.20)',
    gold: '#E0B54F',
    goldSoft: 'rgba(224, 181, 79, 0.16)',
    danger: '#F06A6A',
    dangerSoft: 'rgba(240, 106, 106, 0.14)',
    textPrimary: '#F2F4EE',
    textSecondary: '#B5C2B2',
    textMuted: '#899886',
    textOnPrimary: '#0A160B',
    shadowColor: '#000000',
  },
};
