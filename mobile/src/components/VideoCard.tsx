import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { cachedPoster, getPoster } from '@/lib/videoThumb';
import { useTheme } from '@/theme/ThemeContext';

// Cuánto hay que quedarse en una tarjeta para que su video se cargue.
const DWELL_MS = 150;
// Cuánto se espera antes de admitir que el video se está demorando. Si demora,
// es preferible ver el desenfoque con su ruedita que un corte.
const SPINNER_AFTER_MS = 400;

// La tarjeta de video: miniatura desenfocada siempre, y encima el video una vez
// que te quedaste un momento mirándola.
//
// El principio, aprendido a golpes: NADA nativo se reutiliza entre videos. Antes
// había un solo player y un solo VideoView a los que se les cambiaba la fuente,
// y siempre quedaba algún instante con el video anterior todavía adentro — de
// ahí venían todos los parpadeos. Ahora cada video tiene su propio player, que
// nace y muere con él, igual que una foto estrena su propia vista.
export function VideoCard({ uri }: { uri: string }) {
  const { colors } = useTheme();
  // El póster se deriva de la uri en el propio render, no es estado: si fuera
  // estado, al cambiar de video quedaría pintado el desenfoque del anterior
  // hasta que un efecto lo actualizara.
  const [generated, setGenerated] = useState<{ uri: string; poster: string | null } | null>(null);
  const poster = cachedPoster(uri) ?? (generated?.uri === uri ? generated.poster : null);

  // Mientras la miniatura del video nuevo no esté lista se sigue mostrando la
  // anterior, desenfocada. Antes en ese hueco se veía el fondo liso, que al ser
  // oscuro se leía como un parpadeo negro. Un desenfoque que se queda un
  // instante de más no se nota; un rectángulo de color sí.
  const lastPoster = useRef<string | null>(null);
  if (poster) lastPoster.current = poster;
  const shownPoster = poster ?? lastPoster.current;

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
      {/* La tarjeta SIEMPRE tiene fondo, para que no haya un hueco vacío. Va en
          el tono del fondo de la app, no en un color oscuro: si llega a verse,
          se confunde con la pantalla en vez de leerse como un parpadeo. */}
      <View style={[styles.backdrop, { backgroundColor: colors.background }]} />

      {/* Fondo desenfocado para que un video horizontal no quede recortado ni
          deje bandas negras. Sin transición (fundía desde la miniatura anterior)
          y sin recyclingKey (limpiaba la vista y dejaba un parpadeo en blanco). */}
      {shownPoster && (
        <Image
          source={{ uri: shownPoster }}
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
  // La rueda de carga solo si el video se está demorando de verdad. Mostrarla
  // siempre hacía que apareciera y desapareciera en un suspiro: eso era el
  // parpadeo, no el video.
  const [slow, setSlow] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(0);
  const scrubbing = useRef(false);

  const video = useSharedValue(0);
  const videoStyle = useAnimatedStyle(() => ({ opacity: video.value }));
  const controls = useSharedValue(0);
  const controlsStyle = useAnimatedStyle(() => ({ opacity: controls.value }));

  useEffect(() => {
    const t = setTimeout(() => setSlow(true), SPINNER_AFTER_MS);
    return () => clearTimeout(t);
  }, []);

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
      {/* `styles.hidden` es la clave: la opacidad 0 es un valor estático del
          estilo, no algo que Reanimated tenga que alcanzar a aplicar en el
          primer cuadro. Aunque el animador llegue tarde, la vista ya nace
          invisible y nunca se ve el TextureView en negro. El estilo animado va
          último, así que cuando sube a 1 manda él. */}
      <Animated.View style={[styles.fill, styles.hidden, videoStyle]} pointerEvents="none">
        <VideoView
          player={player}
          // Fondo transparente: si el video no llena la tarjeta, lo que se ve
          // en los bordes es el desenfoque de abajo y no un marco negro.
          style={[styles.fill, styles.clear]}
          contentFit="contain"
          nativeControls={false}
          // ESTO era el parpadeo negro al arrancar: ExoPlayer tapa su superficie
          // con una vista negra hasta que llega el primer frame. Apagándola, la
          // superficie se queda transparente y abajo sigue el desenfoque.
          useExoShutter={false}
          // Por defecto Android usa un SurfaceView, que el sistema compone en su
          // propia capa e ignora la opacidad del contenedor. El TextureView es
          // una vista normal del árbol, así que sí se deja desvanecer.
          surfaceType="textureView"
          // El aviso nativo de que el primer frame ya está en pantalla. Antes
          // esto se adivinaba con un timer, que era una carrera contra el
          // repintado.
          // Un par de cuadros de margen: el aviso llega en el borde exacto en
          // que el frame se compone, y arrancar el fundido justo ahí deja ver
          // la superficie todavía sin pintar.
          onFirstFrameRender={() => {
            setTimeout(() => {
              setShown(true);
              video.value = withTiming(1, { duration: 180 });
              controls.value = withTiming(1, { duration: 180 });
            }, 50);
          }}
        />
      </Animated.View>

      {!shown && slow && (
        <Animated.View entering={FadeIn.duration(200)} style={styles.playBtn}>
          <ActivityIndicator color="#fff" />
        </Animated.View>
      )}

      {/* Los controles entran con el mismo fundido del video, no de golpe. */}
      <Animated.View
        style={[StyleSheet.absoluteFill, controlsStyle]}
        // Invisibles todavía: no deben recibir toques.
        pointerEvents={shown ? 'box-none' : 'none'}
      >
        <Pressable style={styles.playBtn} onPress={togglePlay}>
          <Ionicons name={playing ? 'pause' : 'play'} size={28} color="#fff" />
        </Pressable>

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
      </Animated.View>
    </>
  );
}

function fmt(s: number) {
  const t = Math.max(0, Math.floor(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  fill: { flex: 1, width: '100%' },
  backdrop: StyleSheet.absoluteFillObject,
  hidden: { opacity: 0 },
  clear: { backgroundColor: 'transparent' },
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
