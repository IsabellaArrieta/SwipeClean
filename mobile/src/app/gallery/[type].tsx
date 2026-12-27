import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { CircleIconButton, PillButton } from '@/components/ui';
import Thumb from '@/components/Thumb';
import { SwipePearl } from '@/components/SwipePearl';
import { FastScrollbar } from '@/components/FastScrollbar';
import { useTheme } from '@/theme/ThemeContext';
import {
  ensurePermission,
  getTotalCount,
  isDemoMode,
  queryMediaPage,
  requestOrOpenSettings,
  type Media,
  type MediaKind,
} from '@/lib/media';
import { trashIds } from '@/lib/db';
import { clearCheckpoint, getCheckpoint } from '@/lib/storage';
import { useTrashStore } from '@/store/useTrashStore';
import { useSwipeStore } from '@/store/useSwipeStore';
import { Semantic } from '@/theme/tokens';

const COLS = 3;
const FIRST_PAGE = 120;
const NEXT_PAGE = 120;
// Máximo de items a cargar de golpe para poder saltar a donde va la revisión.
// Tiene que superar lo que llevas revisado o la galería abriría más arriba.
const START_CAP = 15000;

export default function Gallery() {
  const params = useLocalSearchParams<{ type: MediaKind }>();
  const kind: MediaKind = params.type === 'video' ? 'video' : 'photo';
  const title = kind === 'photo' ? 'Galería de fotos' : 'Galería de videos';
  const noun = kind === 'photo' ? 'fotos' : 'videos';
  const router = useRouter();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const sendToTrash = useTrashStore((s) => s.sendToTrash);

  const rowH = (width - 8) / COLS;

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Media[]>([]);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [firstVisible, setFirstVisible] = useState(0);
  const [initialIndex, setInitialIndex] = useState(0);
  const [noPermission, setNoPermission] = useState(false);
  const listRef = useRef<FlashListRef<Media>>(null);
  const runId = useRef(0);
  const cursor = useRef<string | undefined>(undefined);
  const hasMore = useRef(true);
  const loadingMore = useRef(false);
  const trashedRef = useRef<Set<string>>(new Set());
  const itemsRef = useRef<Media[]>([]);
  itemsRef.current = items;

  // Posición medida contra el alto real del contenido (no contra una altura de
  // fila estimada): así la barra no se desfasa de la del sistema tras miles de filas.
  const onScroll = useCallback(
    (e: {
      nativeEvent: {
        contentOffset: { y: number };
        contentSize: { height: number };
        layoutMeasurement: { height: number };
      };
    }) => {
      const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
      const scrollable = Math.max(1, contentSize.height - layoutMeasurement.height);
      const frac = Math.min(1, Math.max(0, contentOffset.y / scrollable));
      const n = itemsRef.current.length;
      const idx = n > 0 ? Math.min(n - 1, Math.round(frac * (n - 1))) : 0;
      setFirstVisible(idx);
    },
    [],
  );

  const loadNext = useCallback(async () => {
    if (loadingMore.current || !hasMore.current) return;
    loadingMore.current = true;
    const myRun = runId.current;
    const page = await queryMediaPage(kind, { after: cursor.current, first: NEXT_PAGE });
    if (myRun !== runId.current) return;
    cursor.current = page.cursor;
    hasMore.current = page.hasMore;
    setItems((prev) => {
      const seen = new Set(prev.map((m) => m.id));
      const fresh = page.items.filter((m) => !seen.has(m.id) && !trashedRef.current.has(m.id));
      return fresh.length ? [...prev, ...fresh] : prev;
    });
    loadingMore.current = false;
  }, [kind]);

  const reload = useCallback(async () => {
    const myRun = ++runId.current;
    setLoading(true);
    setItems([]);
    setSelected(new Set());
    setInitialIndex(0);
    cursor.current = undefined;
    hasMore.current = true;
    loadingMore.current = false;
    await ensurePermission();

    const [count, trashedArr, cp] = await Promise.all([
      getTotalCount(kind),
      trashIds(),
      getCheckpoint(kind),
    ]);
    if (myRun !== runId.current) return;
    trashedRef.current = new Set(trashedArr);
    setTotal(count);

    // Arrancamos donde va la revisión: los revisados son justo los que están
    // por encima en el orden (más nuevo primero), así que su cantidad es el
    // índice del elemento que estás revisando ahora.
    const startIdx = Math.min(cp?.count ?? 0, START_CAP);
    const firstCount = Math.min(START_CAP, startIdx + FIRST_PAGE);

    const page = await queryMediaPage(kind, { first: firstCount });
    if (myRun !== runId.current) return;
    cursor.current = page.cursor;
    hasMore.current = page.hasMore;
    setNoPermission(!!page.noPermission);
    const list = page.items.filter((m) => !trashedRef.current.has(m.id));
    setItems(list);
    setInitialIndex(Math.min(startIdx, Math.max(0, list.length - 1)));
    setFirstVisible(Math.min(startIdx, Math.max(0, list.length - 1)));
    setLoading(false);
  }, [kind]);

  useEffect(() => {
    reload();
    return () => {
      runId.current++;
    };
  }, [reload]);

  const toggle = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: Media }) => (
      <Thumb
        uri={item.uri}
        kind={item.kind}
        size={rowH}
        selected={selected.has(item.id)}
        onPress={() => toggle(item.id)}
      />
    ),
    [rowH, selected, toggle],
  );

  const onSendToTrash = async () => {
    const rows = items.filter((m) => selected.has(m.id)).map((m) => ({
      id: m.id,
      uri: m.uri,
      kind: m.kind,
      name: m.name,
      dateAdded: Math.round(m.timeMs / 1000),
      trashedAt: Date.now(),
    }));
    await sendToTrash(rows);
    const gone = new Set(rows.map((r) => r.id));
    setItems((prev) => prev.filter((m) => !gone.has(m.id)));
    setTotal((t) => Math.max(0, t - gone.size));
    setSelected(new Set());
  };

  // Volvemos a la pantalla de swipe que ya está en la pila (en vez de apilar
  // otra), y le pasamos la posición exacta del elemento elegido.
  const onJump = async () => {
    const id = [...selected][0];
    const i = items.findIndex((x) => x.id === id);
    if (i < 0) return;
    await useSwipeStore.getState().load(kind, { id, time: items[i].timeMs, index: i });
    if (router.canGoBack()) router.back();
    else router.replace(`/swipe/${kind}`);
  };

  // "Empezar de nuevo": reinicia la revisión de ESTE tipo (fotos o videos, sin
  // tocar el otro) y vuelve a la pantalla de swipe empezando desde el principio.
  const onReset = async () => {
    await clearCheckpoint(kind);
    await useSwipeStore.getState().load(kind);
    if (router.canGoBack()) router.back();
    else router.replace(`/swipe/${kind}`);
  };

  // La barra se mide contra el total, igual que el contador de al lado: si se
  // midiera contra lo cargado, marcaría 85% estando en la foto 899 de 24169.
  const loadedMax = Math.max(1, items.length - 1);
  const totalMax = Math.max(1, total - 1);
  const progress = Math.min(1, firstVisible / totalMax);
  const seek = (f: number) => {
    if (items.length === 0) return;
    // El objetivo se calcula sobre el total, pero solo podemos saltar a lo que
    // ya está cargado; al topar, pedimos la siguiente página.
    const wanted = Math.round(Math.min(1, Math.max(0, f)) * totalMax);
    const target = Math.min(wanted, loadedMax);
    try {
      listRef.current?.scrollToIndex({ index: target, animated: false });
    } catch {}
    if (target > loadedMax - 30) loadNext();
  };

  return (
    <SafeAreaView style={styles.flex}>
      <View style={styles.header}>
        <CircleIconButton name="arrow-back" onPress={() => router.back()} />
        <SwipePearl size={34} mood="tranquila" />
        <Text style={[styles.title, { color: colors.onSurface }]} numberOfLines={1}>
          {title} ({total})
        </Text>
        <Text style={[styles.link, { color: colors.primary }]} onPress={() => router.push('/trash')}>
          Papelera
        </Text>
      </View>

      {!loading && noPermission && (
        <Text
          style={[styles.demo, { color: Semantic.amber }]}
          onPress={() => {
            requestOrOpenSettings().then((g) => {
              if (g) reload();
            });
          }}
        >
          Sin permiso - toca para permitir acceso a tu galería
        </Text>
      )}
      {!loading && !noPermission && isDemoMode() && (
        <Text
          style={[styles.demo, { color: Semantic.amber }]}
          onPress={() => {
            requestOrOpenSettings().then((g) => {
              if (g) reload();
            });
          }}
        >
          Modo demo - toca para dar acceso a tu galería
        </Text>
      )}

      {!loading && total > 0 && (
        <View style={styles.progressRow}>
          <View style={[styles.scrollTrack, { backgroundColor: colors.primary + '1A' }]}>
            <View
              style={[
                styles.scrollFill,
                { backgroundColor: colors.primary, width: `${Math.min(1, progress) * 100}%` },
              ]}
            />
          </View>
          <Text style={[styles.counter, { color: colors.onSurfaceVariant }]}>
            {Math.min(total, firstVisible + 1)} / {total} {noun}
          </Text>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : items.length === 0 ? (
        <View style={styles.center}>
          {noPermission ? (
            <>
              <Text style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}>
                Permite acceso a tus {noun} para verlos aquí.
              </Text>
              <Text style={{ color: colors.primary, marginTop: 10 }} onPress={() => { requestOrOpenSettings().then((g) => { if (g) reload(); }); }}>
                Permitir acceso
              </Text>
            </>
          ) : (
            <>
              <SwipePearl size={90} mood="descansa" />
              <Text style={{ color: colors.onSurfaceVariant, marginTop: 12, textAlign: 'center' }}>No hay elementos pendientes por revisar</Text>
            </>
          )}
        </View>
      ) : (
        <View style={styles.flex}>
          <FlashList
            ref={listRef}
            data={items}
            extraData={selected}
            keyExtractor={(m) => m.id}
            numColumns={COLS}
            contentContainerStyle={{ padding: 4 }}
            initialScrollIndex={initialIndex}
            onScroll={onScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            onEndReached={loadNext}
            onEndReachedThreshold={1.5}
            drawDistance={rowH * 8}
            renderItem={renderItem}
          />
          <FastScrollbar
            progress={progress}
            label={`${Math.min(total, firstVisible + 1)} / ${total}`}
            count={items.length}
            onSeek={seek}
          />
        </View>
      )}

      <View style={[styles.footer, { borderColor: colors.border }]}>
        <View style={styles.rowGap}>
          <PillButton label="Saltar aquí" onPress={onJump} disabled={selected.size !== 1} style={styles.grow} />
          <PillButton
            label="A papelera"
            icon="trash-outline"
            variant="danger"
            onPress={onSendToTrash}
            disabled={selected.size === 0}
            style={styles.grow}
          />
        </View>
        <PillButton label="Empezar de nuevo" icon="refresh" onPress={onReset} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 },
  title: { flex: 1, fontSize: 20, fontFamily: 'Manrope_800ExtraBold', fontWeight: '800', letterSpacing: -0.2 },
  link: { fontSize: 13, fontWeight: '600' },
  demo: { fontSize: 12, textAlign: 'center', paddingBottom: 6, fontWeight: '600' },
  progressRow: { paddingHorizontal: 16, paddingBottom: 6, gap: 4 },
  scrollTrack: { height: 3, borderRadius: 2, overflow: 'hidden' },
  scrollFill: { height: 3, borderRadius: 2 },
  counter: { fontSize: 11, textAlign: 'right' },
  footer: { borderTopWidth: 1, padding: 12, gap: 8 },
  rowGap: { flexDirection: 'row', gap: 8 },
  grow: { flex: 1 },
});
