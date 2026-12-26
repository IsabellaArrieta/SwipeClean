import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { usePathname } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Indigo, Rose, Semantic } from '@/theme/tokens';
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
    t.value = withRepeat(withSequence(withTiming(1, { duration }), withTiming(0, { duration })), -1, false);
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
];
const ARRANGEMENTS: Record<string, Placement[]> = {
  '': HOME,
  stats: [
    { navX: -150, navY: 120, navScale: 1.18 },
    { navX: 140, navY: -90, navScale: 0.88 },
    { navX: -110, navY: -130, navScale: 1.12 },
  ],
  info: [
    { navX: -170, navY: 190, navScale: 0.84 },
    { navX: 160, navY: 130, navScale: 1.22 },
    { navX: 150, navY: -170, navScale: 1.06 },
  ],
  trash: [
    { navX: 130, navY: 160, navScale: 1.14 },
    { navX: -160, navY: -100, navScale: 0.9 },
    { navX: 70, navY: -175, navScale: 1.16 },
  ],
  swipe: [
    { navX: -120, navY: -140, navScale: 1.2 },
    { navX: 175, navY: 70, navScale: 0.86 },
    { navX: -145, navY: 125, navScale: 1.08 },
  ],
  gallery: [
    { navX: 165, navY: -80, navScale: 0.88 },
    { navX: -130, navY: 165, navScale: 1.2 },
    { navX: 120, navY: 140, navScale: 0.94 },
  ],
};

export function Blobs({ isDark }: { isDark: boolean }) {
  const o = isDark ? 0.8 : 1;
  const pathname = usePathname();

  const arrangement = useMemo(
    () => ARRANGEMENTS[pathname.split('/')[1] ?? ''] ?? HOME,
    [pathname],
  );

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Blob
        color={Rose[600]}
        size={520}
        opacity={0.95 * o}
        top={-190}
        right={-170}
        duration={10000}
        {...arrangement[0]}
      />
      <Blob
        color={Indigo[400]}
        size={470}
        opacity={0.8 * o}
        top={300}
        left={-200}
        duration={12500}
        {...arrangement[1]}
      />
      <Blob
        color={Semantic.amberLight}
        size={450}
        opacity={0.75 * o}
        bottom={-150}
        right={-150}
        duration={9500}
        {...arrangement[2]}
      />
    </View>
  );
}
