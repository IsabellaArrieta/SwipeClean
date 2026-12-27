import { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '@/theme/ThemeContext';
import { Glass } from '@/components/Glass';
import { Periwinkle, Semantic, Snow, Indigo, radius } from '@/theme/tokens';
import { fonts } from '@/theme/typography';

export function CircleIconButton({
  name,
  onPress,
  disabled,
}: {
  name: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} disabled={disabled}>
      <Glass
        radius={20}
        intensity={0}
        tintColor={colors.primary + (disabled ? '14' : '33')}
        borderColor={disabled ? colors.primary + '1F' : colors.primary}
        style={[
          styles.circleBtn,
          !disabled && { boxShadow: `0 0 18px ${colors.primary}59` },
        ]}
      >
        <Ionicons name={name} size={20} color={disabled ? colors.primary + '66' : colors.primary} />
      </Glass>
    </Pressable>
  );
}

export function Header({
  title,
  onBack,
  right,
}: {
  title: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.header}>
      {onBack && <CircleIconButton name="arrow-back" onPress={onBack} />}
      <Text style={[styles.title, { color: colors.onSurface }]} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

type Variant = 'primary' | 'secondary' | 'danger' | 'keep';

export function PillButton({
  label,
  onPress,
  variant = 'secondary',
  icon,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const filled = variant !== 'secondary';
  const fg =
    variant === 'primary'
      ? colors.onPrimary
      : variant === 'danger' || variant === 'keep'
        ? Snow.white
        : colors.primary;
  const opacity = disabled ? 0.4 : 1;
  const content = (
    <>
      {icon && <Ionicons name={icon} size={14} color={fg} style={{ marginRight: 6 }} />}
      <Text style={{ color: fg, fontFamily: fonts.bold, fontWeight: '700', fontSize: 13 }}>{label}</Text>
    </>
  );

  const tint =
    variant === 'primary'
      ? colors.primary + 'F2'
      : variant === 'danger'
        ? Semantic.danger + 'F2'
        : variant === 'keep'
          ? Periwinkle[600] + 'F2'
          : colors.primary + '26';

  const glowColor =
    variant === 'primary'
      ? colors.primary
      : variant === 'danger'
        ? Semantic.danger
        : variant === 'keep'
          ? Periwinkle[500]
          : colors.primary + '66';

  return (
    <Pressable onPress={onPress} disabled={disabled} style={[{ opacity }, style]}>
      <Glass
        radius={radius.md}
        intensity={0}
        tintColor={tint}
        borderColor={glowColor}
        style={[
          styles.pill,
          !disabled && filled && { boxShadow: `0 6px 18px ${glowColor}55` },
        ]}
      >
        {content}
      </Glass>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 12,
  },
  title: { flex: 1, fontSize: 18, fontFamily: fonts.bold, fontWeight: '700' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  circleBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  pill: {
    height: 40,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
});

export { Indigo };
