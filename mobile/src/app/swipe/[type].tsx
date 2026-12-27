import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { CircleIconButton, PillButton } from '@/components/ui';
import { SwipeCard, type SwipeCardHandle } from '@/components/SwipeCard';
import { VideoCard } from '@/components/VideoCard';
import { SwipePearl } from '@/components/SwipePearl';
import { useTheme } from '@/theme/ThemeContext';
import { Semantic, radius } from '@/theme/tokens';
import { fonts } from '@/theme/typography';
import { ensurePermission, isDemoMode, requestOrOpenSettings, type MediaKind } from '@/lib/media';
import { getPoster } from '@/lib/videoThumb';
import { VideoPoster } from '@/components/VideoPoster';
import { useSwipeStore } from '@/store/useSwipeStore';

export default function SwipeScreen() {
  const params = useLocalSearchParams<{ type: MediaKind }>();
  const kind: MediaKind = params.type === 'video' ? 'video' : 'photo';
  const label = kind === 'photo' ? 'Fotos' : 'Videos';
  const router = useRouter();
  const { colors } = useTheme();

  const [ready, setReady] = useState(false);
  const [reaction, setReaction] = useState<'tranquila' | 'celebra' | 'lenguita' | 'preocupada' | 'piensa' | 'sorprendida' | 'risa'>('tranquila');
  const cardRef = useRef<SwipeCardHandle>(null);
  const {
    loading: rawLoading,
    queue,
    index,
    total,
    reviewed,
    history,
    hasMore,
    loadingMore,
    noPermission,
    load,
    swipeLeft: doSwipeLeft,
    swipeRight: doSwipeRight,
    undo,
  } = useSwipeStore();
  const react = useCallback((mood: 'celebra' | 'lenguita' | 'preocupada' | 'sorprendida' | 'risa') => {
    setReaction(mood);
    setTimeout(() => setReaction('tranquila'), 900);
  }, []);
  const swipeRight = useCallback(() => { react('sorprendida'); doSwipeRight(); }, [doSwipeRight, react]);
  const swipeLeft = useCallback(() => { react('risa'); doSwipeLeft(); }, [doSwipeLeft, react]);

  // El store es compartido entre Fotos y Videos. Hasta que no cargue el tipo
  // que toca, la cola todavía es la del otro: si la usáramos, VideoCard se
  // montaría con un JPEG (miniaturas que no se pueden generar, y el player
  // reventando con "shared object already released").
  const storeKind = useSwipeStore((s) => s.kind);
  const synced = storeKind === kind;
  const loading = rawLoading || !synced;

  const reload = useCallback(() => load(kind), [load, kind]);

  useEffect(() => {
    ensurePermission().finally(() => setReady(true));
  }, []);

  // Al volver a entrar al mismo tipo la cola ya está en el store: recargar
  // otra vez solo hacía esperar de nuevo por lo mismo. "Saltar aquí" y
  // "Empezar de nuevo" llaman a load() por su cuenta, así que no se pierden.
  useEffect(() => {
    if (!ready) return;
    const s = useSwipeStore.getState();
    if (s.kind !== kind || s.queue.length === 0) reload();
  }, [ready, reload, kind]);

  const onBack = useCallback(() => router.back(), [router]);

  // Deshacer con la animación al revés: si se fue a papelera volvió por la
  // izquierda, si se quedó por la derecha.
  const onUndo = useCallback(() => {
    const last = history[history.length - 1];
    if (!last) return;
    cardRef.current?.undoFrom(last.kind === 'trashed' ? -1 : 1);
    undo();
  }, [history, undo]);

  // Precarga lo que sigue para que aparezca al instante al deslizar.
  useEffect(() => {
    if (!synced) return;
    const upcoming = queue.slice(index + 1, index + 4);
    if (kind === 'photo') {
      Image.prefetch(
        upcoming.map((m) => m.uri),
        { cachePolicy: 'memory-disk' },
      );
    } else {
      // Además de generar la miniatura, la dejamos decodificada en memoria: si
      // no, al pasar la carta al frente había que decodificarla ahí mismo y se
      // veía el hueco entre un desenfoque y el siguiente.
      upcoming.forEach((m) =>
        getPoster(m.uri).then((p) => {
          if (p) Image.prefetch(p, { cachePolicy: 'memory-disk' });
        }),
      );
    }
  }, [queue, index, kind, synced]);

  const waitingMore = synced && index >= queue.length && (hasMore || loadingMore);
  const done = synced && !loading && index >= queue.length && !hasMore && !loadingMore;
  const current = synced ? queue[index] : undefined;
  const next = synced ? queue[index + 1] : undefined;
  const progress = total === 0 ? 0 : reviewed / total;

  // La foto se ve completa (sin recortar) sobre un fondo desenfocado de sí
  // misma, así una horizontal no queda cortada ni deja bandas vacías.
  const renderMedia = (uri: string) =>
    kind === 'video' ? (
      <VideoCard uri={uri} />
    ) : (
      <View style={styles.media}>
        <Image
          source={{ uri }}
          style={styles.blurBg}
          contentFit="cover"
          blurRadius={90}
          cachePolicy="memory-disk"
          transition={0}
        />
        <Image
          source={{ uri }}
          style={styles.media}
          contentFit="contain"
          cachePolicy="memory-disk"
          transition={0}
        />
      </View>
    );

  return (
    <View style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <View style={styles.header}>
          <CircleIconButton name="arrow-back" onPress={onBack} />
          <View style={styles.titleRow}>
            <SwipePearl size={52} mood={loading ? 'piensa' : reaction} />
            <Text style={[styles.title, { color: colors.onSurface }]}>{label}</Text>
          </View>
          <CircleIconButton name="images-outline" onPress={() => router.push(`/gallery/${kind}`)} />
          <CircleIconButton name="arrow-undo" onPress={onUndo} disabled={history.length === 0} />
        </View>

        {!loading && noPermission && (
          <Pressable
            style={styles.demo}
            onPress={() => {
              requestOrOpenSettings().then((granted) => {
                if (granted) reload();
              });
            }}
          >
            <Ionicons name="lock-closed-outline" size={14} color={Semantic.amber} />
            <Text style={[styles.demoText, { color: Semantic.amber }]}>
              Sin permiso - toca para permitir acceso a tu galería
            </Text>
          </Pressable>
        )}
        {!loading && !noPermission && isDemoMode() && (
          Platform.OS === 'web' ? (
            <View style={styles.demo}>
              <Ionicons name="images-outline" size={14} color={Semantic.amber} />
              <Text style={[styles.demoText, { color: Semantic.amber }]}>Modo demo (web)</Text>
            </View>
          ) : (
            <Pressable
              style={styles.demo}
              onPress={() => {
                requestOrOpenSettings().then((granted) => {
                  if (granted) reload();
                });
              }}
            >
              <Ionicons name="images-outline" size={14} color={Semantic.amber} />
              <Text style={[styles.demoText, { color: Semantic.amber }]}>
                Modo demo - toca para dar acceso a tu galería
              </Text>
            </Pressable>
          )
        )}

        <View style={styles.progressWrap}>
          <Text style={[styles.progressText, { color: colors.onSurfaceVariant }]}>
            {loading ? `Cargando ${label.toLowerCase()}…` : `Revisaste ${reviewed} de ${total}`}
          </Text>
          <View style={[styles.track, { backgroundColor: colors.primary + '18' }]}>
            {!loading && (
              <LinearGradient
                colors={['#56152B', '#9DB8DE']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.fill, { width: `${progress * 100}%`, boxShadow: '0 0 8px rgba(218,98,125,0.45)' }]}
              />
            )}
          </View>
        </View>

        <View style={styles.cardArea}>
          {loading || waitingMore || (!done && !current) ? (
            <View style={{ alignItems: 'center', gap: 14 }}>
              <SwipePearl size={96} mood="piensa" />
              <Text style={[styles.stateText, { color: colors.onSurfaceVariant }]}>
                {loading ? `Cargando ${label.toLowerCase()}…` : 'Preparando más…'}
              </Text>
            </View>
          ) : done || !current ? (
            noPermission ? (
              <View style={{ alignItems: 'center', gap: 12, paddingHorizontal: 24 }}>
                <SwipePearl size={110} mood="error" />
                <Text style={[styles.stateTitle, { color: colors.onSurface, textAlign: 'center' }]}>
                  Permiso pendiente
                </Text>
                <Text style={[styles.stateText, { color: colors.onSurfaceVariant, textAlign: 'center' }]}>
                  Permite acceso a tus {label.toLowerCase()} para revisarlos.
                </Text>
                <PillButton
                  label="Permitir acceso"
                  variant="primary"
                  onPress={() => {
                    requestOrOpenSettings().then((granted) => {
                      if (granted) reload();
                    });
                  }}
                />
              </View>
            ) : (
              <View style={{ alignItems: 'center', gap: 12, paddingHorizontal: 24 }}>
                <SwipePearl size={110} mood={total === 0 ? 'descansa' : 'celebra'} />
                <Text style={[styles.stateTitle, { color: colors.onSurface, textAlign: 'center' }]}>
                  {total === 0 ? `No hay ${label.toLowerCase()}` : 'Todo limpio'}
                </Text>
                <Text style={[styles.stateText, { color: colors.onSurfaceVariant, textAlign: 'center' }]}>
                  {total === 0
                    ? `No encontramos ${label.toLowerCase()} para revisar.`
                    : `Revisaste ${reviewed} ${label.toLowerCase()}. Tu galería quedó más ligera.`}
                </Text>
              </View>
            )
          ) : (
            <SwipeCard
              ref={cardRef}
              frontKey={current.id}
              front={renderMedia(current.uri)}
              back={
                next
                  ? kind === 'photo'
                    ? renderMedia(next.uri)
                    : <VideoPoster uri={next.uri} />
                  : null
              }
              onSwipeRight={swipeRight}
              onSwipeLeft={swipeLeft}
            />
          )}
        </View>

        {!loading && !done && !waitingMore && current && (
          <View style={[styles.dateChip, { backgroundColor: colors.primary + '14' }]}>
            <Ionicons name="calendar-outline" size={13} color={colors.onSurfaceVariant} />
            <Text style={[styles.dateText, { color: colors.onSurfaceVariant }]}>
              {formatDate(current.timeMs)}
            </Text>
          </View>
        )}

        {!loading && !done && !waitingMore && (
          <View style={styles.actions}>
            <PillButton
              label="✕  A papelera"
              variant="danger"
              onPress={() => cardRef.current?.swipe(-1)}
              style={styles.actionBtn}
            />
            <PillButton
              label="✓  Se queda"
              variant="keep"
              onPress={() => cardRef.current?.swipe(1)}
              style={styles.actionBtn}
            />
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

// "12 de marzo de 2024 · 14:32" (sin Intl, que no siempre está en Hermes).
function formatDate(ms: number) {
  if (!ms) return 'Sin fecha';
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()} · ${hh}:${mm}`;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  header: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 8 },
  titleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  title: { fontSize: 24, fontFamily: fonts.extrabold, fontWeight: '800', letterSpacing: -0.3 },
  demo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  demoText: { fontSize: 12, fontFamily: fonts.semibold, fontWeight: '600' },
  progressWrap: { paddingHorizontal: 20, paddingVertical: 12, gap: 10 },
  progressText: { fontSize: 12, fontFamily: fonts.semibold, fontWeight: '600' },
  track: { height: 4, borderRadius: radius.pill, overflow: 'visible' },
  fill: { height: 4, borderRadius: radius.pill },
  cardArea: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 16 },
  media: { flex: 1, width: '100%' },
  blurBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  stateTitle: { fontSize: 32, fontFamily: fonts.display, fontWeight: '400', lineHeight: 38 },
  stateText: { fontSize: 14, fontFamily: fonts.regular, lineHeight: 20 },
  dateChip: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    marginBottom: 12,
  },
  dateText: { fontSize: 12, fontFamily: fonts.medium, fontWeight: '500' },
  actions: { flexDirection: 'row', gap: 14, paddingHorizontal: 24, paddingBottom: 16 },
  actionBtn: { flex: 1, height: 52, borderRadius: radius.xl },
});
