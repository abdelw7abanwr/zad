import { ThemePreference, ZadColors, ZadTheme } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useZadStore } from '@/store/useZadStore';

export function useAppTheme(): {
  theme: ZadTheme;
  isDark: boolean;
  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => Promise<void>;
  toggleLightDark: () => Promise<void>;
} {
  const systemScheme = useColorScheme();
  const themePreference = useZadStore((state) => state.themePreference);
  const setThemePreference = useZadStore((state) => state.setThemePreference);

  const resolved: 'light' | 'dark' =
    themePreference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : themePreference;

  const isDark = resolved === 'dark';
  const theme = isDark ? ZadColors.dark : ZadColors.light;

  const toggleLightDark = async () => {
    await setThemePreference(isDark ? 'light' : 'dark');
  };

  return {
    theme,
    isDark,
    themePreference,
    setThemePreference,
    toggleLightDark,
  };
}
