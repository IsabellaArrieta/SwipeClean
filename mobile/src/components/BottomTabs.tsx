import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/typography';
import { Glass } from '@/components/Glass';

type TabKey = 'home' | 'stats' | 'info';

export function BottomTabs({ active }: { active: TabKey }) {
  const router = useRouter();
  const { colors, isDark } = useTheme();

  return (
    <Glass
      style={styles.tabBar}
      radius={30}
      blur
      intensity={isDark ? 45 : 55}
      tintColor={isDark ? 'rgba(46,18,32,0.48)' : 'rgba(255,240,246,0.55)'}
      accentColor="#FFFFFF"
    >
      <Tab
        icon="home"
        label="Inicio"
        active={active === 'home'}
        onPress={() => router.replace('/')}
      />
      <Tab
        icon="bar-chart"
        label="Estadísticas"
        active={active === 'stats'}
        onPress={() => router.replace('/stats')}
      />
      <Tab
        icon="heart"
        label="Info"
        active={active === 'info'}
        onPress={() => router.replace('/info')}
      />
    </Glass>
  );
}

function Tab({
  icon,
  label,
  active,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const color = active ? colors.primary : colors.onSurfaceVariant;
  return (
    <Pressable style={styles.tab} onPress={onPress} disabled={active}>
      <View style={[styles.iconWrap, active && { backgroundColor: colors.primary + '1A' }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={[styles.tabLabel, { color, fontFamily: active ? fonts.bold : fonts.medium }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 16,
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  tab: { flex: 1, alignItems: 'center', gap: 3 },
  iconWrap: {
    width: 42,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: { fontSize: 11 },
});
