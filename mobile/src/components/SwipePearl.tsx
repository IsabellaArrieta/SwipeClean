import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeContext';

export type Mood = 'tranquila' | 'piensa' | 'celebra' | 'descansa' | 'error' | 'lenguita' | 'preocupada' | 'sorprendida' | 'risa';

export function SwipePearl({
  size = 72,
  mood = 'tranquila',
  style,
  onPress,
  chewing = false,
}: {
  size?: number;
  mood?: Mood;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  chewing?: boolean;
}) {
  const [poked, setPoked] = useState(false);
  const shownMood: Mood = poked ? 'lenguita' : mood;
  const handlePress = () => {
    setPoked(true);
    onPress?.();
    setTimeout(() => setPoked(false), 900);
  };
  const { isDark } = useTheme();
  const float = useSharedValue(0);
  const blink = useSharedValue(1);
  const chew = useSharedValue(0);

  useEffect(() => {
    float.value = 0;
    float.value = withRepeat(
      withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [float]);

  useEffect(() => {
    if (shownMood === 'descansa') {
      blink.value = 0.08;
      return;
    }
    blink.value = 1;
    blink.value = withRepeat(
      withSequence(
        withDelay(3200, withTiming(0.08, { duration: 90 })),
        withTiming(1, { duration: 120 }),
        withDelay(180, withTiming(0.08, { duration: 80 })),
        withTiming(1, { duration: 120 }),
      ),
      -1,
      false,
    );
  }, [blink, shownMood]);

  useEffect(() => {
    if (!chewing) { chew.value = withTiming(0, { duration: 120 }); return; }
    chew.value = 0;
    chew.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 110, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 110, easing: Easing.in(Easing.quad) }),
      ),
      4,
      false,
    );
  }, [chewing, chew]);

  const wrapStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(float.value, [0, 1], [size * 0.04, -size * 0.04]) + interpolate(chew.value, [0, 1], [0, -size * 0.03]) },
      { scaleX: interpolate(chew.value, [0, 1], [1, 1.06]) },
      { scaleY: interpolate(chew.value, [0, 1], [1, 0.92]) },
    ],
  }));

  const eyeStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: blink.value }],
  }));

  const mouthChewStyle = useAnimatedStyle(() => ({
    transform: [
      { scaleY: interpolate(chew.value, [0, 1], [0.35, 1]) },
      { scaleX: interpolate(chew.value, [0, 1], [1, 1.15]) },
    ],
  }));

  const r = size / 2;
  const eyeW = Math.max(4, size * 0.1);
  const eyeH = Math.max(5, size * 0.13);
  const eyeGap = size * 0.22;
  const eyeTop = size * 0.42;
  const eyeColor = isDark ? '#2A0B18' : '#2F1A0F';
  const cheekColor = isDark ? 'rgba(250,224,233,0.35)' : 'rgba(250,224,233,0.75)';
  const mouthTop = size * 0.6;

  const shellColors = (['#FFF9FB', '#FAE0E9', '#DEEAF8', '#E2CBB7'] as const);
  const irisColors = (['rgba(250,224,233,0.9)', 'rgba(222,234,248,0.9)', 'rgba(226,203,183,0.7)'] as const);

  const eyeShiftX = shownMood === 'piensa' ? eyeW * 0.45 : shownMood === 'lenguita' ? eyeW * 0.15 : 0;
  const eyeShiftY = shownMood === 'piensa' ? -eyeH * 0.25 : 0;
  const sad = shownMood === 'error' || shownMood === 'preocupada';
  const happy = shownMood === 'celebra' || shownMood === 'tranquila' || shownMood === 'lenguita';
  const mouthW = size * (shownMood === 'celebra' || shownMood === 'risa' ? 0.24 : shownMood === 'lenguita' ? 0.2 : shownMood === 'sorprendida' ? 0.14 : 0.18);
  const mouthH = size * (shownMood === 'celebra' || shownMood === 'risa' ? 0.11 : shownMood === 'lenguita' ? 0.09 : shownMood === 'sorprendida' ? 0.14 : 0.07);

  return (
    <Pressable onPress={handlePress} hitSlop={8}>
      <Animated.View style={[{ width: size, height: size }, wrapStyle, style]}>
        <LinearGradient
          colors={[...irisColors]}
          start={{ x: 0.1, y: 0.1 }}
          end={{ x: 0.9, y: 0.9 }}
          style={[styles.shell, { width: size, height: size, borderRadius: r, opacity: shownMood === 'error' ? 0.85 : 1 }]}
        >
          <LinearGradient
            colors={[...shellColors]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: r, opacity: 0.92 }]}
          />
          <LinearGradient
            colors={['rgba(255,255,255,0.85)', 'rgba(255,255,255,0.0)']}
            style={{ position: 'absolute', top: size * 0.08, left: size * 0.14, width: size * 0.42, height: size * 0.28, borderRadius: size * 0.2, transform: [{ rotate: '-18deg' }] }}
          />
          <View style={{ position: 'absolute', top: size * 0.56, right: size * 0.16, width: size * 0.12, height: size * 0.08, borderRadius: size * 0.06, backgroundColor: 'rgba(222,234,248,0.55)' }} />

          {/* Face */}
          <Animated.View style={[styles.face, { top: eyeTop, left: 0, right: 0, height: eyeH + 6 }, eyeStyle]}>
            <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: eyeGap, transform: [{ translateX: eyeShiftX }, { translateY: eyeShiftY }] }}>
              {shownMood === 'risa' ? (
                <Text style={{ color: eyeColor, fontSize: eyeH * 1.5, lineHeight: eyeH * 1.8, fontWeight: '900' }}>{'>'}</Text>
              ) : (
                <View style={{
                  width: shownMood === 'sorprendida' ? eyeW * 1.25 : eyeW,
                  height: shownMood === 'lenguita' ? eyeH * 0.2 : shownMood === 'sorprendida' ? eyeW * 1.25 : eyeH,
                  borderRadius: eyeW * 2,
                  backgroundColor: eyeColor,
                }} />
              )}
              {shownMood === 'risa' ? (
                <Text style={{ color: eyeColor, fontSize: eyeH * 1.5, lineHeight: eyeH * 1.8, fontWeight: '900' }}>{'<'}</Text>
              ) : (
                <View style={{
                  width: shownMood === 'sorprendida' ? eyeW * 1.25 : eyeW,
                  height: shownMood === 'sorprendida' ? eyeW * 1.25 : eyeH,
                  borderRadius: eyeW * 2,
                  backgroundColor: eyeColor,
                }} />
              )}
            </View>
          </Animated.View>

          {(shownMood === 'celebra' || shownMood === 'risa') && (
            <>
              <View style={{ position: 'absolute', top: eyeTop + eyeH * 0.9, left: size * 0.18, width: size * 0.12, height: size * 0.07, borderRadius: 999, backgroundColor: cheekColor }} />
              <View style={{ position: 'absolute', top: eyeTop + eyeH * 0.9, right: size * 0.18, width: size * 0.12, height: size * 0.07, borderRadius: 999, backgroundColor: cheekColor }} />
            </>
          )}

          {shownMood === 'sorprendida' && (
            <View style={{ position: 'absolute', top: mouthTop, left: (size - mouthW) / 2, width: mouthW, height: mouthH, borderRadius: mouthW, borderWidth: 2, borderColor: eyeColor, backgroundColor: 'rgba(232,140,165,0.25)' }} />
          )}

          {shownMood === 'risa' && !chewing && (
            <View style={{ position: 'absolute', top: mouthTop - 1, left: (size - mouthW) / 2, width: mouthW, height: mouthH, borderBottomLeftRadius: mouthW, borderBottomRightRadius: mouthW, borderWidth: 2, borderTopWidth: 0, borderColor: eyeColor, backgroundColor: 'rgba(232,140,165,0.25)' }} />
          )}

          {chewing && (
            <Animated.View style={[{ position: 'absolute', top: mouthTop - size * 0.01, left: (size - mouthW * 1.1) / 2, width: mouthW * 1.1, height: mouthH * 1.35, borderRadius: mouthW, borderWidth: 2, borderColor: eyeColor, backgroundColor: 'rgba(232,140,165,0.35)' }, mouthChewStyle]} />
          )}

          {shownMood !== 'descansa' && shownMood !== 'lenguita' && shownMood !== 'sorprendida' && shownMood !== 'risa' && (
            <View
              style={{
                position: 'absolute',
                top: mouthTop,
                left: (size - mouthW) / 2,
                width: mouthW,
                height: happy && shownMood !== 'piensa' ? mouthH : 2,
                borderBottomLeftRadius: happy && shownMood !== 'piensa' && !sad ? mouthW : 2,
                borderBottomRightRadius: happy && shownMood !== 'piensa' && !sad ? mouthW : 2,
                borderTopLeftRadius: sad ? mouthW : 2,
                borderTopRightRadius: sad ? mouthW : 2,
                borderBottomWidth: happy && shownMood !== 'piensa' && !sad ? 2 : 0,
                borderTopWidth: sad ? 2 : 0,
                backgroundColor: shownMood === 'piensa' ? eyeColor : 'transparent',
                borderColor: eyeColor,
              }}
            />
          )}

          {shownMood === 'lenguita' && (
            <View style={{ position: 'absolute', top: mouthTop - 1, left: (size - mouthW) / 2, width: mouthW, alignItems: 'center' }}>
              <View style={{ width: mouthW, height: mouthH, borderBottomLeftRadius: mouthW, borderBottomRightRadius: mouthW, borderBottomWidth: 2, borderLeftWidth: 2, borderRightWidth: 2, borderColor: eyeColor }} />
              <View style={{ marginTop: -1, width: mouthW * 0.45, height: mouthH * 0.9, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, backgroundColor: '#E88CA5' }} />
            </View>
          )}
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shell: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
    shadowColor: '#FFFFFF',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  face: { position: 'absolute' },
});
