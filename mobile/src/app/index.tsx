import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '@/theme/ThemeContext';
import { Semantic, radius } from '@/theme/tokens';
import { fonts } from '@/theme/typography';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Glass } from '@/components/Glass';
import { SwipePearl } from '@/components/SwipePearl';
import { BottomTabs } from '@/components/BottomTabs';
import { getCheckpoint } from '@/lib/storage';
import { ensurePermission, getTotalCount, requestOrOpenSettings } from '@/lib/media';
import { useTrashStore } from '@/store/useTrashStore';

const miles = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

type Pending = { photo: number; video: number; totalPhoto: number; totalVideo: number };

export default function Home() {
  const { colors, isDark } = useTheme();
  const router = useRouter();
  const items = useTrashStore((s) => s.items);
  const refresh = useTrashStore((s) => s.refresh);
  const [pending, setPending] = useState<Pending | null>(null);
  const [perm, setPerm] = useState<'loading' | 'granted' | 'denied'>('loading');

  const loadCounts = useCallback(async () => {
    const [tp, tv, cp, cv] = await Promise.all([
      getTotalCount('photo'),
      getTotalCount('video'),
      getCheckpoint('photo'),
      getCheckpoint('video'),
    ]);
    return {
      photo: Math.max(0, tp - (cp?.count ?? 0)),
      video: Math.max(0, tv - (cv?.count ?? 0)),
      totalPhoto: tp,
      totalVideo: tv,
    } as Pending;
  }, []);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        refresh();
        const granted = await ensurePermission();
        if (!alive) return;
        if (!granted) {
          setPerm('denied');
          setPending(null);
          return;
        }
        setPerm('granted');
        const next = await loadCounts();
        if (!alive) return;
        setPending(next);
      })();
      return () => {
        alive = false;
      };
    }, [loadCounts, refresh]),
  );

  const totalPending = pending ? pending.photo + pending.video : null;
  const mood = perm === 'denied' ? 'error' : pending === null ? 'piensa' : totalPending === 0 ? 'celebra' : 'tranquila';

  return (
    <View style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.topRow}>
            <View style={styles.brandRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.brand, { color: colors.onSurface }]}>SwipeClean</Text>
                <Text style={[styles.sub, { color: colors.onSurfaceVariant }]}>
                  Una galería más ligera, un swipe a la vez.
                </Text>
              </View>
            </View>
            <ThemeToggle />
          </View>

          <Glass
            style={styles.hero}
            radius={radius.xl}
            intensity={0}
            tintColor={isDark ? 'rgba(94,41,43,0.28)' : 'rgba(252,214,228,0.42)'}
            accentColor="#FFFFFF"
          >
            <View style={styles.heroRow}>
              <SwipePearl size={96} mood={mood} />
              <View style={styles.heroCopy}>
                {perm === 'denied' ? (
                  <>
                    <Text style={[styles.heroTitle, { color: colors.onSurface }]}>Permiso pendiente</Text>
                    <Text style={[styles.heroSub, { color: colors.onSurfaceVariant }]}>
                      Permite acceso a tus fotos y videos para empezar a revisar.
                    </Text>
                    <Pressable
                      onPress={async () => {
                        const ok = await requestOrOpenSettings();
                        if (ok) {
                          setPerm('granted');
                          setPending(await loadCounts());
                        }
                      }}
                    >
                      <LinearGradient
                        colors={isDark ? ['#E2CBB7', '#CFB29A'] : ['#56152B', '#DA627D']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.cta}
                      >
                        <Text style={[styles.ctaText, { color: colors.onPrimary }]}>Permitir acceso</Text>
                      </LinearGradient>
                    </Pressable>
                  </>
                ) : pending === null ? (
                  <>
                    <Text style={[styles.heroTitle, { color: colors.onSurface }]}>Preparando tu galería</Text>
                    <Text style={[styles.heroSub, { color: colors.onSurfaceVariant }]}>Contando lo que falta por revisar…</Text>
                  </>
                ) : totalPending === 0 ? (
                  <>
                    <Text style={[styles.heroTitle, { color: colors.onSurface }]}>Todo al día</Text>
                    <Text style={[styles.heroSub, { color: colors.onSurfaceVariant }]}>
                      Tu galería está lista. Nada pendiente por revisar.
                    </Text>
                  </>
                ) : (
                  <>
                    <Text style={[styles.heroKicker, { color: colors.onSurfaceVariant }]}>Te faltan</Text>
                    <Text style={[styles.heroNumber, { color: colors.onSurface }]}>{miles(totalPending!)}</Text>
                    <Text style={[styles.heroSub, { color: colors.onSurfaceVariant }]}>
                      elementos por revisar ({miles(pending.photo)} fotos · {miles(pending.video)} videos)
                    </Text>
                  </>
                )}
              </View>
            </View>
          </Glass>

          <View style={styles.bentoRow}>
            <BentoCard
              icon="images-outline"
              gradient={['#56152B', '#DA627D']}
              glow="rgba(218,98,125,0.38)"
              tintColor={isDark ? 'rgba(218,98,125,0.18)' : 'rgba(247,194,214,0.52)'}
              title="Fotos"
              count={pending ? (pending.photo === 0 ? 'Al día' : miles(pending.photo)) : '…'}
              caption={pending && pending.photo > 0 ? 'pendientes' : pending ? 'todo revisado' : 'cargando'}
              progress={pending && pending.totalPhoto > 0 ? (pending.totalPhoto - pending.photo) / pending.totalPhoto : 0}
              onPress={() => router.push('/swipe/photo')}
            />
            <BentoCard
              icon="videocam-outline"
              gradient={['#5F7FA8', '#9DB8DE']}
              glow="rgba(124,156,196,0.38)"
              tintColor={isDark ? 'rgba(124,156,196,0.18)' : 'rgba(201,220,244,0.55)'}
              title="Videos"
              count={pending ? (pending.video === 0 ? 'Al día' : miles(pending.video)) : '…'}
              caption={pending && pending.video > 0 ? 'pendientes' : pending ? 'todo revisado' : 'cargando'}
              progress={pending && pending.totalVideo > 0 ? (pending.totalVideo - pending.video) / pending.totalVideo : 0}
              onPress={() => router.push('/swipe/video')}
            />
          </View>

          <Pressable onPress={() => router.push('/trash')} style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.985 : 1 }] }]}>
            <Glass
              style={styles.trashRow}
              radius={radius.xl}
              intensity={0}
              tintColor={isDark ? 'rgba(142,74,126,0.20)' : 'rgba(228,190,218,0.46)'}
              accentColor="#B8649F"
            >
              <LinearGradient colors={['#5B2A52', '#B8649F']} style={styles.trashIcon}>
                <Ionicons name="trash-outline" size={20} color="#FFF9FB" />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={[styles.trashTitle, { color: colors.onSurface }]}>Papelera</Text>
                <Text style={[styles.trashSub, { color: colors.onSurfaceVariant }]}>
                  {items.length} {items.length === 1 ? 'elemento esperando' : 'elementos esperando'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.onSurfaceVariant} />
            </Glass>
          </Pressable>

          <Pressable onPress={() => router.push('/feed')} style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.985 : 1 }] }]}>
            <Glass
              style={styles.trashRow}
              radius={radius.xl}
              intensity={0}
              tintColor={isDark ? 'rgba(86,21,43,0.22)' : 'rgba(250,224,233,0.52)'}
              accentColor="#DA627D"
            >
              <LinearGradient colors={['#56152B', '#DA627D']} style={styles.trashIcon}>
                <Ionicons name="sparkles-outline" size={20} color="#FFF9FB" />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={[styles.trashTitle, { color: colors.onSurface }]}>¿No te decides?</Text>
                <Text style={[styles.trashSub, { color: colors.onSurfaceVariant }]}>Dale una foto random a Pearl</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.onSurfaceVariant} />
            </Glass>
          </Pressable>
        </ScrollView>

        <BottomTabs active="home" />
      </SafeAreaView>
    </View>
  );
}

function BentoCard({
  icon,
  gradient,
  glow,
  tintColor,
  title,
  count,
  caption,
  progress,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  gradient: [string, string];
  glow: string;
  tintColor: string;
  title: string;
  count: string;
  caption: string;
  progress: number;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.bentoPress, { transform: [{ scale: pressed ? 0.975 : 1 }] }]}>
      <Glass style={styles.bentoCard} radius={radius.xl} intensity={0} tintColor={tintColor} accentColor={gradient[1]}>
        <View style={styles.bentoHead}>
          <LinearGradient colors={gradient} style={[styles.bentoIcon, { boxShadow: `0 8px 20px ${glow}` }]}>
            <Ionicons name={icon} size={20} color="#FFF9FB" />
          </LinearGradient>
          <Text style={[styles.bentoTitle, { color: colors.onSurface }]}>{title}</Text>
        </View>
        <View style={styles.bentoCountRow}>
          <Text style={[styles.bentoCount, { color: colors.onSurface }]}>{count}</Text>
          <Text style={[styles.bentoCaption, { color: colors.onSurfaceVariant }]}>{caption}</Text>
        </View>
        <View style={[styles.progressTrack, { backgroundColor: colors.onSurface + '18' }]}>
          <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.progressFill, { width: `${Math.max(6, progress * 100)}%`, boxShadow: `0 0 8px ${gradient[1]}55` }]} />
        </View>
        <View style={styles.bentoFooter}>
          <Text style={[styles.bentoAction, { color: colors.primary }]}>Revisar</Text>
          <Ionicons name="arrow-forward" size={14} color={colors.primary} />
        </View>
      </Glass>
    </Pressable>
  );
}



const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 22, paddingVertical: 14, paddingBottom: 116, gap: 16 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  brand: { fontSize: 30, fontFamily: fonts.extrabold, fontWeight: '800', letterSpacing: -0.8 },
  sub: { fontSize: 13, fontFamily: fonts.regular, marginTop: 2, lineHeight: 18 },
  hero: { padding: 18 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  heroCopy: { flex: 1, gap: 6 },
  heroKicker: { fontSize: 13, fontFamily: fonts.medium },
  heroNumber: { fontSize: 40, fontFamily: fonts.extrabold, fontWeight: '800', lineHeight: 44, letterSpacing: -0.5 },
  heroTitle: { fontSize: 30, fontFamily: fonts.extrabold, lineHeight: 34, letterSpacing: -0.3 },
  heroSub: { fontSize: 13, fontFamily: fonts.regular, lineHeight: 19 },
  cta: { alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999 },
  ctaText: { fontSize: 13, fontFamily: fonts.bold, fontWeight: '700' },
  bentoRow: { flexDirection: 'row', gap: 14 },
  bentoPress: { flex: 1 },
  bentoCard: { padding: 14, minHeight: 168, gap: 10 },
  bentoHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bentoIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoTitle: { fontSize: 15, fontFamily: fonts.bold, fontWeight: '700', flex: 1 },
  bentoCountRow: { gap: 2 },
  bentoCount: { fontSize: 30, fontFamily: fonts.extrabold, fontWeight: '800', lineHeight: 34, letterSpacing: -0.3 },
  bentoCaption: { fontSize: 12, fontFamily: fonts.medium },
  progressTrack: { height: 5, borderRadius: 999, overflow: 'visible' },
  progressFill: { height: 5, borderRadius: 999, minWidth: 6 },
  bentoFooter: { marginTop: 'auto', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bentoAction: { fontSize: 13, fontFamily: fonts.bold, fontWeight: '700' },
  trashRow: { paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 14 },
  trashIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  trashTitle: { fontSize: 15, fontFamily: fonts.bold, fontWeight: '700' },
  trashSub: { fontSize: 12, fontFamily: fonts.regular, marginTop: 2 },
  tabBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 16,
    flexDirection: 'row',
    paddingVertical: 12,
  },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
  tabLabel: { fontSize: 11 },
  activeDot: { width: 4, height: 4, borderRadius: 2, marginTop: 2 },
});
