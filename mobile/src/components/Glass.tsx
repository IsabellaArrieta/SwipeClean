import { type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';

import { useTheme } from '@/theme/ThemeContext';

// Superficie de cristal: un velo translúcido con borde claro, opcionalmente
// sobre un desenfoque real del fondo.
//
// Sobre `blur` en Android: el desenfoque real de expo-blur (`dimezisBlurView`)
// está marcado como experimental y redibuja el árbol de vistas dentro de su
// propio bitmap, así que además de devolver un lavado plano —en vez de dejar
// reconocer lo que hay detrás— arrastra el contenido que va encima y lo deja
// borroso. Para superficies con texto conviene `blur={false}`: queda
// translúcida de verdad y las letras nítidas. En iOS el desenfoque es nativo
// y no tiene ese problema.
export function Glass({
  children,
  style,
  radius = 28,
  intensity = 60,
  tintColor,
  borderColor,
  blur = false,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  intensity?: number;
  /** velo de color sobre el desenfoque (usa rgba) */
  tintColor?: string;
  borderColor?: string;
  /** desenfoque real del fondo; con texto encima déjalo apagado (ver nota) */
  blur?: boolean;
}) {
  const { colors, isDark } = useTheme();
  const defaultTint = isDark ? colors.surface : 'rgba(255,255,255,0.7)';
  const bgTint = tintColor !== undefined ? tintColor : defaultTint;

  return (
    <View
      style={[
        styles.base,
        {
          borderRadius: radius,
          backgroundColor: bgTint,
          borderColor: borderColor ?? colors.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { borderWidth: 1, overflow: 'hidden' },
  veil: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
});
