import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { cachedPoster, getPoster } from '@/lib/videoThumb';

// Cuánto hay que quedarse en una tarjeta para que su video se cargue.
const DWELL_MS = 150;

// La tarjeta de video: miniatura desenfocada siempre, y encima el video una vez
// que te quedaste un momento mirándola.
//
// El principio, aprendido a golpes: NADA nativo se reutiliza entre videos. Antes
// había un solo player y un solo VideoView a los que se les cambiaba la fuente,
// y siempre quedaba algún instante con el video anterior todavía adentro — de
// ahí venían todos los parpadeos. Ahora cada video tiene su propio player, que
// nace y muere con él, igual que una foto estrena su propia vista.
export function VideoCard({ uri }: { uri: string }) {
  // El póster se deriva de la uri en el propio render, no es estado: si fuera
  // estado, al cambiar de video quedaría pintado el desenfoque del anterior
  // hasta que un efecto lo actualizara.
  const [generated, setGenerated] = useState<{ uri: string; poster: string | null } | null>(null);
  const poster = cachedPoster(uri) ?? (generated?.uri === uri ? generated.poster : null);

  // Se guarda PARA CUÁL uri se armó, no un booleano: así al cambiar de video la
  // condición ya es falsa en el primer render, sin esperar a ningún efecto.
  const [armedFor, setArmedFor] = useState<string | null>(null);
  const armed = armedFor === uri;

  // Si la carta de atrás ya generó la miniatura, aquí se toma de la caché sin
  // esperar; esto es solo para cuando no alcanzó a estar lista.
  useLayoutEffect(() => {
    if (cachedPoster(uri)) return;
    let alive = true;
    getPoster(uri).then((p) => {
      if (alive) setGenerated({ uri, poster: p });
    });
    return () => {
      alive = false;
    };
  }, [uri]);

  // Pasando rápido la tarjeta se va antes de que esto dispare y no se carga
  // nada: deslizar videos queda tan fluido como deslizar fotos.
  useEffect(() => {
    const timer = setTimeout(() => setArmedFor(uri), DWELL_MS);
    return () => clearTimeout(timer);
  }, [uri]);

  return (
    <View style={styles.fill}>
      {/* La tarjeta SIEMPRE tiene fondo. Si la miniatura todavía no existe, sin
          esto no se pinta nada y se ve un hueco blanco al cambiar de video. */}
      <View style={styles.backdrop} />

      {/* Fondo desenfocado para que un video horizontal no quede recortado ni
          deje bandas negras. Sin transición (fundía desde la miniatura anterior)
          y sin recyclingKey (limpiaba la vista y dejaba un parpadeo en blanco). */}
      {poster && (
        <Image
          source={{ uri: poster }}
          style={styles.poster}
          contentFit="cover"
          blurRadius={90}
          transition={0}
          cachePolicy="memory-disk"
        />
      )}

      {armed ? <VideoLayer key={uri} uri={uri} /> : null}
    </View>
  );
}

// El video en sí, con sus controles. Vive y muere con una uri: se monta con su
// player ya apuntando al archivo y al desmontarse expo-video lo libera.
function VideoLayer({ uri }: { uri: string }) {
  // La fuente va en la construcción, no con replaceAsync: se ahorra un viaje
  // asíncrono, que era buena parte de la demora al arrancar.
  const player = useVideoPlayer({ uri }, (p) => {
    p.loop = true;
    p.muted = true;
    // Arrancar cuanto antes: el mínimo de buffer para reproducir.
    p.bufferOptions = { minBufferForPlayback: 0, preferredForwardBufferDuration: 2 };
    p.play();
  });

  const [shown, setShown] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(0);
  const scrubbing = useRef(false);

  const opacity = useSharedValue(0);
  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  // Solo para mover el slider y el reloj; que el video aparezca no depende de
  // este timer.
  useEffect(() => {
    const id = setInterval(() => {
      try {
        if (scrubbing.current) return;
        setDur(player.duration || 0);
        setPos(player.currentTime || 0);
      } catch {
        // el player ya se liberó (se salió de la tarjeta)
      }
    }, 250);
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
    <>
      <Animated.View style={[styles.fill, animStyle]} pointerEvents="none">
        <VideoView
          player={player}
          style={styles.fill}
          contentFit="contain"
          nativeControls={false}
          // Por defecto Android usa un SurfaceView, que el sistema compone en su
          // propia capa: ignora la opacidad del contenedor y antes del primer
          // frame es un hueco negro. El TextureView es una vista normal del
          // árbol, así que el fundido sí funciona.
          surfaceType="textureView"
          // El aviso nativo de que el primer frame ya está en pantalla. Antes
          // esto se adivinaba con un timer, que era una carrera contra el
          // repintado.
          onFirstFrameRender={() => {
            setShown(true);
            opacity.value = withTiming(1, { duration: 160 });
          }}
        />
      </Animated.View>

      {shown ? (
        <Pressable style={styles.playBtn} onPress={togglePlay}>
          <Ionicons name={playing ? 'pause' : 'play'} size={28} color="#fff" />
        </Pressable>
      ) : (
        <View style={styles.playBtn}>
          <ActivityIndicator color="#fff" />
        </View>
      )}

      {shown && (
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
      )}
    </>
  );
}

function fmt(s: number) {
  const t = Math.max(0, Math.floor(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  fill: { flex: 1, width: '100%' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: '#1E1B2E' },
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
