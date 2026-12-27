import { StyleSheet } from 'react-native';

export const fonts = {
  display: 'InstrumentSerif_400Regular',
  displayItalic: 'InstrumentSerif_400Regular_Italic',
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extrabold: 'Manrope_800ExtraBold',
} as const;

// Pesos coherentes para web/nativo aunque la familia ya defina la variante.
export const type = StyleSheet.create({
  display: { fontFamily: fonts.display, fontWeight: '400' },
  displayItalic: { fontFamily: fonts.displayItalic, fontWeight: '400', fontStyle: 'italic' },
  sansRegular: { fontFamily: fonts.regular, fontWeight: '400' },
  sansMedium: { fontFamily: fonts.medium, fontWeight: '500' },
  sansSemiBold: { fontFamily: fonts.semibold, fontWeight: '600' },
  sansBold: { fontFamily: fonts.bold, fontWeight: '700' },
  sansExtraBold: { fontFamily: fonts.extrabold, fontWeight: '800' },
});
