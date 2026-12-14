export const AppFonts = {
  regular: 'BalooBhaijaan2_400Regular',
  medium: 'BalooBhaijaan2_500Medium',
  semiBold: 'BalooBhaijaan2_600SemiBold',
  bold: 'BalooBhaijaan2_700Bold',
  extraBold: 'BalooBhaijaan2_800ExtraBold',
  quran: 'ScheherazadeNew_400Regular',
  quranBold: 'ScheherazadeNew_700Bold',
} as const;

export type AppFontWeight = keyof typeof AppFonts;
