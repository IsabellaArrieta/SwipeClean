import { useCallback, useState } from 'react';
import { Alert, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';

import { CircleIconButton, PillButton } from '@/components/ui';
import Thumb from '@/components/Thumb';
import { SwipePearl } from '@/components/SwipePearl';
import { useTheme } from '@/theme/ThemeContext';
import { Plum } from '@/theme/tokens';
import { fonts } from '@/theme/typography';
import { useTrashStore } from '@/store/useTrashStore';

const COLS = 3;

export default function Trash() {
  const router = useRouter();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const cell = (width - 8) / COLS;
  const {
    items,
    selected,
    refresh,
    toggle,
    selectAll,
    clearSelection,
    restoreSelected,
    restoreAll,
    deleteSelected,
    emptyTrash,
  } = useTrashStore();
  const [pearlMood, setPearlMood] = useState<'tranquila' | 'celebra' | 'preocupada' | 'risa' | 'sorprendida'>('tranquila');
  const react = (m: 'celebra' | 'preocupada' | 'risa' | 'sorprendida', ms = 900) => { setPearlMood(m); setTimeout(() => setPearlMood('tranquila'), ms); };

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const confirmEmpty = () => {
    const doEmpty = () => { react('risa', 1200); void emptyTrash(); };
    if (Platform.OS === 'web') {
      // @ts-ignore
      if (typeof window !== 'undefined' && window.confirm(`Esto borrara permanentemente los ${items.length} elemento(s).`)) doEmpty();
      return;
    }
    Alert.alert(
      'Vaciar papelera',
      `Esto borrara permanentemente los ${items.length} elemento(s) de tu papelera. Esta accion no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Borrar todo', style: 'destructive', onPress: doEmpty },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.flex}>
      <View style={styles.header}>
        <CircleIconButton name="arrow-back" onPress={() => router.back()} />
        <Text style={[styles.title, { color: colors.onSurface }]}>Papelera ({items.length})</Text>
        {items.length > 0 && <SwipePearl size={52} mood={pearlMood === 'tranquila' ? (items.length >= 5 ? 'preocupada' : 'tranquila') : pearlMood} />}
      </View>

      {items.length === 0 ? (
        <View style={styles.center}>
          <SwipePearl size={96} mood="descansa" />
          <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>Papelera vacía</Text>
          <Text style={{ color: colors.onSurfaceVariant, fontFamily: fonts.regular }}>Nada esperando por ahora.</Text>
        </View>
      ) : (
        <>
          <FlashList
            data={items}
            extraData={selected}
            keyExtractor={(i) => i.id}
            numColumns={COLS}
            contentContainerStyle={{ padding: 4 }}
            renderItem={({ item }) => (
              <Thumb
                uri={item.uri}
                kind={item.kind}
                size={cell}
                selected={selected.has(item.id)}
                onPress={() => toggle(item.id)}
              />
            )}
          />

          <View style={[styles.footer, { borderColor: colors.border }]}>
            <View style={styles.row}>
              <PillButton label="Seleccionar todo" onPress={selectAll} style={styles.grow} />
              <PillButton label="Ninguno" onPress={clearSelection} style={styles.grow} />
            </View>
            <View style={styles.row}>
              <PillButton
                label="Restaurar"
                onPress={() => { react('preocupada'); restoreSelected(); }}
                disabled={selected.size === 0}
                style={styles.grow}
              />
              <PillButton
                label="Eliminar"
                icon="trash-outline"
                variant="danger"
                onPress={deleteSelected}
                disabled={selected.size === 0}
                style={styles.grow}
              />
            </View>
            <PillButton label="Restaurar todo" onPress={() => { react('preocupada', 1200); restoreAll(); }} />
            <PillButton label="Vaciar papelera" icon="trash-outline" variant="danger" onPress={confirmEmpty} />
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 },
  emptyIcon: { width: 64, height: 64, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  emptyTitle: { fontSize: 28, fontFamily: fonts.display, fontWeight: '400' },
  header: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 },
  title: { fontSize: 18, fontFamily: fonts.bold, fontWeight: '700' },
  footer: { borderTopWidth: 1, padding: 12, gap: 8 },
  row: { flexDirection: 'row', gap: 8 },
  grow: { flex: 1 },
});
