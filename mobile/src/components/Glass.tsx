import { type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

import { useTheme } from '@/theme/ThemeContext';

export function Glass({
  children,
  style,
  radius = 28,
  intensity = 60,
  tintColor,
  borderColor,
  accentColor,
  blur = false,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  intensity?: number;
  /** velo de color sobre el desenfoque (usa rgba) */
  tintColor?: string;
  borderColor?: string;
  /** color de brillo del borde/resplandor */
  accentColor?: string;
  /** desenfoque real del fondo; con texto encima dejalo apagado (ver nota) */
  blur?: boolean;
}) {
  const { isDark } = useTheme();
  const accent = accentColor ?? borderColor ?? (isDark ? '#E2CBB7' : '#DA627D');
  const baseColor = isDark ? 'rgba(52,20,36,0.48)' : 'rgba(255,246,249,0.42)';
  const veilColor = tintColor ?? (isDark ? 'rgba(58,24,40,0.18)' : 'rgba(255,249,251,0.10)');

  return (
    <View
      style={[
        styles.base,
        {
          borderRadius: radius,
          borderWidth: 1,
          borderColor: accent,
          backgroundColor: borderColor ? (isDark ? 'rgba(46,18,32,0.45)' : 'rgba(255,249,251,0.16)') : baseColor,
          boxShadow: isDark
            ? `0 10px 28px rgba(0,0,0,0.38), 0 0 16px ${accent}66, 0 0 2px ${accent}AA`
            : `0 10px 26px rgba(86,21,43,0.10), 0 0 20px ${accent}66, 0 0 4px ${accent}99`,
        },
        style,
      ]}
    >
      <View style={[StyleSheet.absoluteFill, { borderRadius: Math.max(0, radius - 1), overflow: 'hidden' }]} pointerEvents="none">
        <BlurView
          intensity={intensity}
          tint={isDark ? 'dark' : 'light'}
          experimentalBlurMethod={blur && Platform.OS === 'android' ? 'dimezisBlurView' : undefined}
          blurReductionFactor={1}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.veil, { backgroundColor: veilColor }]} />
        <LinearGradient
          colors={isDark
            ? [`${accent}30`, 'rgba(124,156,196,0.10)', 'rgba(0,0,0,0.00)']
            : [`${accent}1F`, 'rgba(201,220,244,0.18)', 'rgba(255,255,255,0.00)']}
          start={{ x: 1, y: 1 }}
          end={{ x: 0, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          colors={isDark ? ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.00)'] : ['rgba(255,255,255,0.78)', 'rgba(255,255,255,0.00)']}
          style={styles.highlight}
        />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { overflow: 'visible' },
  veil: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  highlight: { position: 'absolute', top: 0, left: 0, right: 0, height: '45%' },
});
