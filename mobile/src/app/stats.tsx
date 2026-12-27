import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { Header } from '@/components/ui';
import { SwipePearl } from '@/components/SwipePearl';
import { Glass } from '@/components/Glass';
import { BottomTabs } from '@/components/BottomTabs';
import { useTheme } from '@/theme/ThemeContext';
import { getTotalCount } from '@/lib/media';
import { dayKey, getActivity, getCheckpoint, type Activity } from '@/lib/storage';
import { useTrashStore } from '@/store/useTrashStore';
import { Indigo, Semantic, radius } from '@/theme/tokens';
import { fonts } from '@/theme/typography';

const DIAS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

type Data = {
  photo: { total: number; reviewed: number };
  video: { total: number; reviewed: number };
  activity: Activity;
};

export default function Stats() {
  const router = useRouter();
  const { colors } = useTheme();
  const trash = useTrashStore((s) => s.items);
  const refresh = useTrashStore((s) => s.refresh);
  const [data, setData] = useState<Data | null>(null);

  useFocusEffect(
    useCallback(() => {
      refresh();
      Promise.all([
        getTotalCount('photo'),
        getTotalCount('video'),
        getCheckpoint('photo'),
        getCheckpoint('video'),
        getActivity(),
      ]).then(([tp, tv, cp, cv, activity]) =>
        setData({
          photo: { total: tp, reviewed: cp?.count ?? 0 },
          video: { total: tv, reviewed: cv?.count ?? 0 },
          activity,
        }),
      );
    }, [refresh]),
  );

  // Últimos 7 días, del más viejo al de hoy.
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const a = data?.activity[dayKey(d)];
    return { label: DIAS[d.getDay()], kept: a?.kept ?? 0, trashed: a?.trashed ?? 0 };
  });
  const maxDay = Math.max(1, ...days.map((d) => d.kept + d.trashed));
  const semana = days.reduce((n, d) => n + d.kept + d.trashed, 0);
  const weekTrashed = days.reduce((n, d) => n + d.trashed, 0);
  const revisados = (data?.photo.reviewed ?? 0) + (data?.video.reviewed ?? 0);

  return (
    <View style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <Header title="Estadísticas" right={<SwipePearl size={52} mood="tranquila" />} />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.tiles}>
          <Tile
            icon="checkmark-done"
            label="Revisados"
            value={revisados}
            grad={[Indigo[600], Indigo[400]]}
          />
          <Tile
            icon="calendar"
            label="Esta semana"
            value={semana}
            grad={['#5F7FA8', '#9DB8DE']}
          />
          <Tile
            icon="trash"
            label="En papelera"
            value={trash.length}
            grad={['#5B2A52', '#B8649F']}
          />
        </View>

        <Card
          icon="bar-chart"
          grad={[Indigo[600], Indigo[400]]}
          title="Esta semana"
          right={`${weekTrashed} borrados`}
        >
          {semana === 0 ? (
            <Text style={[styles.empty, { color: colors.onSurfaceVariant }]}>
              Todavía no hay actividad esta semana. ¡Desliza algunas fotos!
            </Text>
          ) : (
            <>
              <View style={styles.chart}>
                {days.map((d, i) => (
                  <View key={i} style={styles.col}>
                    <View style={styles.barWrap}>
                      <View
                        style={[
                          styles.bar,
                          {
                            height: `${((d.kept + d.trashed) / maxDay) * 100}%`,
                            boxShadow: `0 0 10px rgba(124,156,196,0.45)`,
                          },
                        ]}
                      >
                        <LinearGradient colors={['#D2A6C6', '#8E4A7E']} style={[styles.barFill, { flex: d.trashed || 0, borderTopLeftRadius: 6, borderTopRightRadius: 6, borderBottomLeftRadius: d.kept ? 0 : 6, borderBottomRightRadius: d.kept ? 0 : 6 }]} />
                        <LinearGradient colors={['#9DB8DE', '#5F7FA8']} style={[styles.barFill, { flex: d.kept || 0, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, borderTopLeftRadius: d.trashed ? 0 : 6, borderTopRightRadius: d.trashed ? 0 : 6 }]} />
                      </View>
                    </View>
                    <Text style={[styles.dayLabel, { color: colors.onSurfaceVariant }]}>{d.label}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.legend}>
                <Dot color="#7C9CC4" label="Conservados" />
                <Dot color="#8E4A7E" label="A papelera" />
              </View>
            </>
          )}
        </Card>

        <Card
          icon="trending-up"
          grad={[Semantic.amber, Semantic.amberLight]}
          title="Progreso de revisión"
        >
          <Progress
            label="Fotos"
            reviewed={data?.photo.reviewed ?? 0}
            total={data?.photo.total ?? 0}
            grad={['#56152B', '#DA627D']}
          />
          <Progress
            label="Videos"
            reviewed={data?.video.reviewed ?? 0}
            total={data?.video.total ?? 0}
            grad={['#5F7FA8', '#9DB8DE']}
          />
        </Card>
        </ScrollView>

        <BottomTabs active="stats" />
      </SafeAreaView>
    </View>
  );
}

// Mismo lenguaje visual que las tarjetas del inicio: vidrio con borde claro y
// una pastilla de degradado con resplandor detrás del ícono.
function useGlass() {
  return {
    blur: true,
    intensity: 30,
  } as const;
}

// El resplandor es un boxShadow del propio color del degradado: `elevation`
// solo da sombra gris.
const glow = (color: string) => `0 4px 24px ${color}A6`;

function Tile({
  icon,
  label,
  value,
  grad,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: number;
  grad: [string, string];
}) {
  const { colors } = useTheme();
  return (
    <Glass style={styles.tile} radius={radius.lg} accentColor={grad[1]} {...useGlass()}>
      <LinearGradient colors={grad} style={[styles.tileIcon, { boxShadow: glow(grad[0]) }]}>
        <Ionicons name={icon} size={18} color="#fff" />
      </LinearGradient>
      <Text style={[styles.tileValue, { color: colors.onSurface }]}>{value}</Text>
      <Text style={[styles.tileLabel, { color: colors.onSurfaceVariant }]}>{label}</Text>
    </Glass>
  );
}

function Card({
  icon,
  grad,
  title,
  right,
  children,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  grad: [string, string];
  title: string;
  right?: string;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Glass style={styles.card} radius={radius.xl} accentColor={grad[1]} {...useGlass()}>
      <View style={styles.cardHead}>
        <LinearGradient colors={grad} style={[styles.cardIcon, { boxShadow: glow(grad[0]) }]}>
          <Ionicons name={icon} size={20} color="#fff" />
        </LinearGradient>
        <Text style={[styles.cardTitle, { color: colors.onSurface, flex: 1 }]}>{title}</Text>
        {right ? <Text style={[styles.weekPill, { color: colors.onSurfaceVariant }]}>{right}</Text> : null}
      </View>
      <View style={[styles.divider, { backgroundColor: colors.onSurface + '14' }]} />
      {children}
    </Glass>
  );
}

function Progress({
  label,
  reviewed,
  total,
  grad,
}: {
  label: string;
  reviewed: number;
  total: number;
  grad: [string, string];
}) {
  const { colors } = useTheme();
  const pct = total > 0 ? Math.min(1, reviewed / total) : 0;
  return (
    <View style={styles.progressRow}>
      <View style={styles.progressHead}>
        <Text style={[styles.progressLabel, { color: colors.onSurface }]}>{label}</Text>
        <Text style={[styles.progressValue, { color: colors.onSurfaceVariant }]}>
          {reviewed} / {total} · {Math.round(pct * 100)}%
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.onSurface + '18' }]}>
        <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.fill, { width: `${Math.max(pct > 0 ? 6 : 0, pct * 100)}%`, boxShadow: `0 0 8px ${grad[1]}55` }]} />
      </View>
    </View>
  );
}

function Dot({ color, label }: { color: string; label: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.dotRow}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.dotLabel, { color: colors.onSurfaceVariant }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 20, gap: 14, paddingBottom: 120 },
  tiles: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, alignItems: 'center', paddingVertical: 16, gap: 3 },
  tileIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  tileValue: { fontSize: 22, fontWeight: '800' },
  tileLabel: { fontSize: 11 },
  card: { padding: 18, gap: 14 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { flex: 1, fontSize: 15, fontFamily: fonts.extrabold, fontWeight: '700' },
  weekPill: { fontSize: 13, fontFamily: fonts.semibold },
  divider: { height: 1, marginTop: -4 },
  empty: { fontSize: 13, lineHeight: 18 },
  chart: { flexDirection: 'row', height: 130, gap: 8 },
  col: { flex: 1, alignItems: 'center', gap: 6 },
  barWrap: { flex: 1, width: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 6, overflow: 'visible', minHeight: 4 },
  barFill: { width: '100%' },
  dayLabel: { fontSize: 11 },
  legend: { flexDirection: 'row', gap: 16 },
  dotRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotLabel: { fontSize: 12 },
  progressRow: { gap: 6 },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressLabel: { fontSize: 14, fontWeight: '600' },
  progressValue: { fontSize: 12 },
  track: { height: 10, borderRadius: 5, overflow: 'visible' },
  fill: { height: '100%', borderRadius: 5 },
});
