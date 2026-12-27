import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { CircleIconButton } from '@/components/ui';
import { SwipePearl } from '@/components/SwipePearl';
import { VideoPoster } from '@/components/VideoPoster';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/typography';
import { radius } from '@/theme/tokens';
import { queryMediaPage, type Media } from '@/lib/media';
import { trashIds, trashInsert } from '@/lib/db';
import { bumpActivity } from '@/lib/storage';

type Mood = 'tranquila' | 'piensa' | 'sorprendida' | 'risa' | 'preocupada' | 'lenguita' | 'celebra';

export default function FeedPearl() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const [item, setItem] = useState<Media | null>(null);
  const [loading, setLoading] = useState(true);
  const [mood, setMood] = useState<Mood>('piensa');
  const [chewing, setChewing] = useState(false);
  const [empty, setEmpty] = useState(false);

  const availableH = Math.max(220, screenH - 340);
  const cardH = Math.min(availableH, 420);
  const cardW = Math.min(screenW - 44, cardH * 0.75, 340);

  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const scale = useSharedValue(1);
  const cardOpacity = useSharedValue(1);
  const busy = useSharedValue(false);

  const loadRandom = useCallback(async () => {
    setLoading(true);
    setMood('piensa');
    try {
      const trashed = new Set(await trashIds());
      const kinds: Array<'photo' | 'video'> = Math.random() > 0.5 ? ['photo', 'video'] : ['video', 'photo'];
      let pool: Media[] = [];
      for (const kind of kinds) {
        const page = await queryMediaPage(kind, { first: 40 });
        pool = pool.concat(page.items.filter((m) => !trashed.has(m.id)));
        if (pool.length >= 20) break;
      }
      if (pool.length === 0) {
        setItem(null);
        setEmpty(true);
      } else {
        setItem(pool[Math.floor(Math.random() * pool.length)]);
        setEmpty(false);
      }
    } catch {
      setItem(null);
      setEmpty(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRandom(); }, [loadRandom]);

  useEffect(() => {
    busy.value = false;
    setChewing(false);
    tx.value = 0;
    ty.value = withSpring(0, { damping: 18, stiffness: 180 });
    scale.value = withSpring(1);
    cardOpacity.value = withTiming(1, { duration: 180 });
  }, [item?.id]);

  const react = (m: Mood, ms = 900) => { setMood(m); setTimeout(() => setMood('tranquila'), ms); };

  const commitFeed = useCallback(async (it: Media) => {
    await trashInsert({
      id: it.id,
      uri: it.uri,
      kind: it.kind,
      name: it.name,
      dateAdded: Math.round(it.timeMs / 1000),
      trashedAt: Date.now(),
    });
    await bumpActivity('trashed');
    await loadRandom();
  }, [loadRandom]);

  const onFed = useCallback(() => {
    if (!item) return;
    const it = item;
    setChewing(true);
    setMood('risa');
    tx.value = withTiming(0, { duration: 220 });
    ty.value = withTiming(-screenH * 0.30, { duration: 260 });
    scale.value = withTiming(0.12, { duration: 260 });
    cardOpacity.value = withTiming(0, { duration: 260 }, () => {
      runOnJS(commitFeed)(it);
    });
    setTimeout(() => { setChewing(false); setMood('tranquila'); }, 900);
  }, [item, commitFeed, screenH]);

  const threshold = -Math.min(180, screenH * 0.22);

  const pan = Gesture.Pan()
    .enabled(!loading && !!item)
    .onUpdate((e) => {
      if (busy.value) return;
      tx.value = e.translationX * 0.35;
      ty.value = e.translationY;
      const p = Math.min(1, Math.max(0, -e.translationY / 220));
      scale.value = 1 - p * 0.18;
    })
    .onEnd((e) => {
      if (busy.value) return;
      if (e.translationY < threshold || e.velocityY < -900) {
        busy.value = true;
        runOnJS(onFed)();
      } else {
        tx.value = withSpring(0);
        ty.value = withSpring(0, { damping: 16, stiffness: 180 });
        scale.value = withSpring(1);
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
    opacity: cardOpacity.value,
  }));

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <CircleIconButton name="arrow-back" onPress={() => router.back()} />
        <Text style={[styles.title, { color: colors.onSurface }]}>Dale a Pearl</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.body}>
        {loading && !item ? (
          <View style={styles.center}>
            <SwipePearl size={110} mood="piensa" />
            <ActivityIndicator color={colors.primary} />
            <Text style={[styles.sub, { color: colors.onSurfaceVariant }]}>Buscando algo para Pearl...</Text>
          </View>
        ) : empty || !item ? (
          <View style={styles.center}>
            <SwipePearl size={120} mood="descansa" />
            <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>No encontré fotos</Text>
            <Text style={[styles.sub, { color: colors.onSurfaceVariant }]}>No hay nada que darle por ahora.</Text>
          </View>
        ) : (
          <>
            <View style={styles.pearlArea}>
              <SwipePearl size={118} mood={mood} chewing={chewing} />
              <Text style={[styles.hint, { color: colors.onSurfaceVariant }]}>Desliza la foto hacia arriba</Text>
            </View>

            <View style={styles.cardWrap}>
              <GestureDetector gesture={pan}>
                <Animated.View style={[styles.card, { width: cardW, height: cardH, backgroundColor: isDark ? '#2A1020' : '#F8E8EE' }, cardStyle]}>
                  {item.kind === 'video' ? (
                    <View style={styles.media}><VideoPoster uri={item.uri} /></View>
                  ) : (
                    <Image source={{ uri: item.uri }} style={styles.media} contentFit="cover" transition={150} />
                  )}
                  <LinearGradient colors={['transparent', 'rgba(20,8,14,0.55)']} style={styles.fade}>
                    <Text style={styles.name} numberOfLines={1}>{item.name || (item.kind === 'video' ? 'Video' : 'Foto')}</Text>
                  </LinearGradient>
                </Animated.View>
              </GestureDetector>
            </View>

            <Pressable onPress={() => { react('preocupada', 600); void loadRandom(); }} style={styles.skip}>
              <Text style={[styles.skipText, { color: colors.onSurfaceVariant }]}>Mejor otra</Text>
            </Pressable>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
  title: { flex: 1, fontSize: 24, fontFamily: fonts.extrabold, letterSpacing: -0.3 },
  body: { flex: 1, paddingHorizontal: 22, paddingBottom: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  sub: { fontSize: 14, fontFamily: fonts.regular, textAlign: 'center' },
  emptyTitle: { fontSize: 24, fontFamily: fonts.extrabold },
  pearlArea: { alignItems: 'center', gap: 8, paddingTop: 6, paddingBottom: 10 },
  hint: { fontSize: 14, fontFamily: fonts.medium, textAlign: 'center' },
  cardWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', overflow: 'hidden', minHeight: 0 },
  card: { alignSelf: 'center', borderRadius: radius.xl, overflow: 'hidden' },
  media: { width: '100%', height: '100%' },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingTop: 40 },
  name: { color: '#FFF7FA', fontSize: 14, fontFamily: fonts.medium },
  skip: { marginTop: 10, alignSelf: 'center', padding: 10 },
  skipText: { fontSize: 14, fontFamily: fonts.semibold, textDecorationLine: 'underline' },
});
