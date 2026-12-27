import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { usePathname } from 'expo-router';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Champagne, Periwinkle, Snow } from '@/theme/tokens';
import { BLOB_GLOW } from '@/components/blobAsset';

const AnimatedImage = Animated.createAnimatedComponent(Image);

// Manchas de fondo tipo "aurora": un glow radial real (PNG con gradiente
// blanco -> transparente, ver scripts/gen-blob.mjs) teñido por color, con una
// deriva lenta y continua para que se sientan vivas detrás del contenido.
function Blob({
  color,
  size,
  opacity,
  top,
  left,
  right,
  bottom,
  driftX = 24,
  driftY = 18,
  duration = 9000,
  navX,
  navY,
  navScale,
}: {
  color: string;
  size: number;
  opacity: number;
  top?: number;
  left?: number;
  right?: number;
  bottom?: number;
  driftX?: number;
  driftY?: number;
  duration?: number;
  navX: number;
  navY: number;
  navScale: number;
}) {
  const t = useSharedValue(0);
  const nx = useSharedValue(navX);
  const ny = useSharedValue(navY);
  const ns = useSharedValue(navScale);

  useEffect(() => {
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [t, duration]);

  // Al cambiar de pantalla las manchas se reacomodan con un resorte lento, así
  // el fondo acompaña la transición en vez de quedarse quieto.
  useEffect(() => {
    const spring = { damping: 17, stiffness: 32, mass: 1.2 };
    nx.value = withSpring(navX, spring);
    ny.value = withSpring(navY, spring);
    ns.value = withSpring(navScale, spring);
  }, [navX, navY, navScale, nx, ny, ns]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: (t.value - 0.5) * 2 * driftX + nx.value },
      { translateY: (t.value - 0.5) * 2 * driftY + ny.value },
      { scale: ns.value },
    ],
  }));

  return (
    <AnimatedImage
      source={BLOB_GLOW}
      tintColor={color}
      contentFit="cover"
      style={[{ position: 'absolute', width: size, height: size, top, left, right, bottom, opacity }, style]}
    />
  );
}

// Disposición por pantalla, escrita a mano en vez de derivada de un hash: así
// ninguna se parece a otra e Inicio conserva la posición de origen (rosa
// arriba a la derecha, en la esquina).
type Placement = { navX: number; navY: number; navScale: number };
const HOME: Placement[] = [
  { navX: 0, navY: 0, navScale: 1 },
  { navX: 0, navY: 0, navScale: 1 },
  { navX: 0, navY: 0, navScale: 1 },
  { navX: 0, navY: 0, navScale: 1 },
];
const ARRANGEMENTS: Record<string, Placement[]> = {
  '': HOME,
  stats: [
    { navX: -150, navY: 120, navScale: 1.18 },
    { navX: 140, navY: -90, navScale: 0.88 },
    { navX: -110, navY: -130, navScale: 1.12 },
    { navX: 80, navY: 60, navScale: 1.0 },
  ],
  info: [
    { navX: -170, navY: 190, navScale: 0.84 },
    { navX: 160, navY: 130, navScale: 1.22 },
    { navX: 150, navY: -170, navScale: 1.06 },
    { navX: -60, navY: -40, navScale: 1.1 },
  ],
  trash: [
    { navX: 130, navY: 160, navScale: 1.14 },
    { navX: -160, navY: -100, navScale: 0.9 },
    { navX: 70, navY: -175, navScale: 1.16 },
    { navX: -40, navY: 40, navScale: 1.0 },
  ],
  swipe: [
    { navX: -120, navY: -140, navScale: 1.2 },
    { navX: 175, navY: 70, navScale: 0.86 },
    { navX: -145, navY: 125, navScale: 1.08 },
    { navX: 60, navY: -20, navScale: 1.05 },
  ],
  gallery: [
    { navX: 165, navY: -80, navScale: 0.88 },
    { navX: -130, navY: 165, navScale: 1.2 },
    { navX: 120, navY: 140, navScale: 0.94 },
    { navX: -50, navY: -60, navScale: 1.0 },
  ],
};

export function Blobs({ isDark }: { isDark: boolean }) {
  const pathname = usePathname();
  const arrangement = useMemo(
    () => ARRANGEMENTS[pathname.split('/')[1] ?? ''] ?? HOME,
    [pathname],
  );

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Blob
        color={isDark ? '#C2476E' : '#EEAFC7'}
        size={600}
        opacity={isDark ? 0.82 : 1}
        top={-150}
        right={-130}
        duration={11000}
        {...arrangement[0]}
      />
      <Blob
        color={isDark ? '#7C9CC4' : '#C7D9F2'}
        size={560}
        opacity={isDark ? 0.38 : 1}
        top={250}
        left={-210}
        duration={13000}
        {...arrangement[1]}
      />
      <Blob
        color={isDark ? Periwinkle[500] : '#B9CEE9'}
        size={520}
        opacity={isDark ? 0.55 : 0.95}
        bottom={30}
        right={-150}
        duration={10000}
        {...arrangement[2]}
      />
      <Blob
        color={isDark ? Champagne[200] : '#F0D2BE'}
        size={460}
        opacity={isDark ? 0.42 : 0.85}
        top={70}
        left={30}
        duration={12000}
        {...arrangement[3]}
      />
    </View>
  );
}
