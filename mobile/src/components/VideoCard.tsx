import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { cachedPoster, getPoster } from '@/lib/videoThumb';

// Player de video con slider y toggle de sonido. Portado de ui/components/VideoPlayerCard.kt.
// El player se crea UNA vez y se le cambia la fuente con replaceAsync — así no se
// libera/recrea entre videos (eso causaba "shared object already released").
export function VideoCard({ uri }: { uri: string }) {
  const player = useVideoPlayer(null, (p) => {
    p.loop = true;
    p.muted = true;
    // Arrancar cuanto antes: pedimos el mínimo de buffer y no adelantamos
    // mucho, así el poster se cambia por el video casi de inmediato.
    p.bufferOptions = { minBufferForPlayback: 0, preferredForwardBufferDuration: 2 };
  });

  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(0);
  const [buffering, setBuffering] = useState(true);
  const [started, setStarted] = useState(false);
  // El póster se deriva de la uri en el propio render, no es estado: si fuera
  // estado, al cambiar de video quedaría pintado el desenfoque del anterior
  // hasta que un efecto lo actualizara (eso era el parpadeo).
  const [generated, setGenerated] = useState<{ uri: string; poster: string | null } | null>(null);
  const poster = cachedPoster(uri) ?? (generated?.uri === uri ? generated.poster : null);

  const scrubbing = useRef(false);
  const startedRef = useRef(false);
  const timedOut = useRef(false);
  const posterReady = useRef(false);
  // El video no se revela sin fondo puesto; el timeout es la red de seguridad.
  posterReady.current = poster !== null || timedOut.current;
  const videoOpacity = useSharedValue(0);
  const videoAnimStyle = useAnimatedStyle(() => ({ opacity: videoOpacity.value }));

  // Si la carta de atrás ya generó la miniatura, arriba se toma de la caché sin
  // esperar; esto es solo para cuando no alcanzó a estar lista.
  useLayoutEffect(() => {
    timedOut.current = false;
    if (cachedPoster(uri)) return;

    let alive = true;
    const timeout = setTimeout(() => {
      timedOut.current = true;
    }, 1200);
    getPoster(uri).then((p) => {
      if (alive) setGenerated({ uri, poster: p });
    });
    return () => {
      alive = false;
      clearTimeout(timeout);
    };
  }, [uri]);

  // useLayoutEffect y no useEffect: hay que apagar la opacidad ANTES de pintar,
  // si no alcanza a verse un cuadro del video anterior en la superficie que se
  // reutiliza.
  useLayoutEffect(() => {
    let cancelled = false;
    setStarted(false);
    setBuffering(true);
    setPos(0);
    setDur(0);
    setPlaying(true);
    startedRef.current = false;
    videoOpacity.value = 0;
    player.replaceAsync({ uri }).then(
      () => {
        if (!cancelled) player.play();
      },
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [uri, player]);

  useEffect(() => {
    const id = setInterval(() => {
      try {
        setBuffering(player.status === 'loading');
        // El video entra solo cuando el fondo desenfocado ya está puesto y la
        // reproducción avanzó un poco. Sin la primera condición el video suele
        // ganarle a la miniatura y se ve el cuadro nítido antes del desenfoque.
        if (
          posterReady.current &&
          player.status === 'readyToPlay' &&
          player.playing &&
          (player.currentTime || 0) > 0.15 &&
          !startedRef.current
        ) {
          startedRef.current = true;
          setStarted(true);
          videoOpacity.value = withTiming(1, { duration: 140 });
        }
        if (scrubbing.current) return;
        setDur(player.duration || 0);
        setPos(player.currentTime || 0);
      } catch {
        // el player ya se liberó (cambio de video / salida de pantalla)
      }
      // 50 ms: a 150 el poster se quedaba puesto hasta un par de cuadros
      // después de que el video ya estaba reproduciendo.
    }, 50);
    return () => clearInterval(id);
  }, [player]);

  const togglePlay = () => {
    playing ? player.pause() : player.play();
    setPlaying(!playing);
  };
  const toggleMute = () => {
    player.muted = !muted;
    setMuted(!muted);
  };

  return (
    <View style={styles.fill}>
      {/* Fondo desenfocado para que un video horizontal no quede recortado
          ni deje bandas negras. */}
      {poster && (
        <Image
          source={{ uri: poster }}
          style={styles.poster}
          contentFit="cover"
          blurRadius={90}
          // Sin transición (fundía desde la miniatura anterior) y sin
          // recyclingKey (limpiaba la vista y dejaba un parpadeo en blanco):
          // así expo-image mantiene lo que hay hasta que la nueva está lista,
          // y como se precarga en memoria, ese cambio es de un solo cuadro.
          transition={0}
          cachePolicy="memory-disk"
        />
      )}

      {/* El player se reutiliza entre videos, así que su superficie sigue
          mostrando el último frame del anterior: en vez de un corte duro,
          hacemos un crossfade sobre el fondo para disimular ese frame.
          A propósito no ponemos el poster nítido encima: se leía como una
          foto fija antes de arrancar. */}
      <Animated.View style={[styles.fill, videoAnimStyle]}>
        <VideoView
          player={player}
          style={styles.fill}
          contentFit="contain"
          nativeControls={false}
        />
      </Animated.View>

      {buffering && !started ? (
        <View style={styles.playBtn}>
          <ActivityIndicator color="#fff" />
        </View>
      ) : (
        <Pressable style={styles.playBtn} onPress={togglePlay}>
          <Ionicons name={playing ? 'pause' : 'play'} size={28} color="#fff" />
        </Pressable>
      )}

      <View style={styles.bottom}>
        <Slider
          style={styles.slider}
          minimumValue={0}
          maximumValue={1}
          value={dur > 0 ? pos / dur : 0}
          minimumTrackTintColor="#fff"
          maximumTrackTintColor="rgba(255,255,255,0.3)"
          thumbTintColor="#fff"
          onSlidingStart={() => (scrubbing.current = true)}
          onValueChange={(v) => setPos(v * dur)}
          onSlidingComplete={(v) => {
            player.currentTime = v * dur;
            scrubbing.current = false;
          }}
        />
        <View style={styles.row}>
          <Text style={styles.time}>
            {fmt(pos)} <Text style={styles.timeDim}>/ {fmt(dur)}</Text>
          </Text>
          <Pressable onPress={toggleMute} hitSlop={10}>
            <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={20} color="#fff" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function fmt(s: number) {
  const t = Math.max(0, Math.floor(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  fill: { flex: 1, width: '100%' },
  poster: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  playBtn: {
    position: 'absolute',
    alignSelf: 'center',
    top: '45%',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 12 },
  slider: { width: '100%', height: 32 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  time: { color: '#fff', fontSize: 12 },
  timeDim: { color: 'rgba(255,255,255,0.7)' },
});
