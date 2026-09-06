<div align="center">

<img src="mobile/assets/images/icon.png" width="128" alt="SwipeClean" />

# ✨ SwipeClean ✨

**Limpia tu galería deslizando.**
Derecha para conservar 💖 · izquierda para mandar a la papelera 🗑️

Nada se borra hasta que tú lo confirmes.

<br />

![Expo](https://img.shields.io/badge/Expo_SDK_54-f1889b?style=for-the-badge&logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-f9a8d4?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-c4b5fd?style=for-the-badge&logo=typescript&logoColor=white)
![Android](https://img.shields.io/badge/Android-fbcfe8?style=for-the-badge&logo=android&logoColor=white)

<a href="https://github.com/IsabellaArrieta/SwipeClean/releases/latest">
  <img src="https://img.shields.io/badge/⬇%20Descargar%20la%20app-f472b6?style=for-the-badge" alt="Descargar" />
</a>

</div>

<br />

Hecha con Expo + React Native, con una sola base de código para Android y iOS.
Por ahora solo se publica y se prueba la versión de **Android** (el `.apk`); la
de iOS no está compilada todavía.

## 📲 Descargar

La última versión instalable está en
[Releases](https://github.com/IsabellaArrieta/SwipeClean/releases/latest):
descarga el `.apk`, ábrelo en el teléfono y permite la instalación desde esa
fuente.

## 💅 Qué hace

- **Revisión con swipe** de fotos y videos, con la tarjeta que rota y sale
  volando, y el fondo cambiando de color según el lado.
- **Retoma donde quedaste**: recuerda el último elemento revisado de cada tipo,
  incluso si cierras la app o te llegan fotos nuevas por WhatsApp.
- **Papelera** con selección múltiple: restaurar, eliminar seleccionados o
  vaciar. El borrado real usa el diálogo de confirmación del sistema.
- **Galería en cuadrícula** con scroll infinito, barra de desplazamiento rápida
  con contador, y miniaturas de video cacheadas en disco.
- **Deshacer** el último swipe.
- **Tema claro/oscuro** con transición animada, guardado entre sesiones.
- Fotos y videos horizontales se ven completos sobre un fondo desenfocado de sí
  mismos, sin recortes ni bandas negras.

## 🧁 Stack

| Pieza | Librería |
|---|---|
| Navegación | `expo-router` (rutas por archivos) |
| Galería y borrado real | `expo-media-library` |
| Papelera (soft-delete) | `expo-sqlite` |
| Checkpoint y preferencias | `AsyncStorage` |
| Estado | `zustand` |
| Gestos y animaciones | `react-native-reanimated` + `react-native-gesture-handler` |
| Listas grandes | `@shopify/flash-list` |
| Imágenes | `expo-image` |
| Video | `expo-video` + `expo-video-thumbnails` |

## 🗂️ Estructura

```
mobile/
  src/
    app/                    Pantallas (expo-router)
      _layout.tsx           Stack raíz, tema, gestos
      index.tsx             Inicio
      swipe/[type].tsx      Revisión (type = photo | video)
      gallery/[type].tsx    Galería en cuadrícula
      trash.tsx             Papelera
      stats.tsx  info.tsx   Estadísticas y créditos
    components/             SwipeCard, VideoCard, Thumb, FastScrollbar, ui…
    lib/                    media, db (sqlite), storage, videoThumb
    store/                  useSwipeStore, useTrashStore
    theme/                  Paleta y contexto de tema
  scripts/gen-icons.mjs     Genera los íconos de la app
```

## 🚀 Correr el proyecto

Necesitas Node y una **development build** instalada en el teléfono (la app
lleva librerías nativas, así que Expo Go no sirve).

```bash
cd mobile
npx expo start --dev-client
```

Abre la app en el teléfono y conéctala al QR. A partir de ahí, cada cambio en el
código recarga solo.

### 📦 Compilar el APK

Solo hace falta al agregar una librería nativa o al tocar `app.json`. Si tocaste
`app.json`, primero hay que volcar la configuración al proyecto nativo:

```bash
npx expo prebuild --platform android
```

Y después, desde `mobile/android`:

```bash
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

El resultado queda en `android/app/build/outputs/apk/release/app-release.apk`.

En Windows hay tres detalles que hacen fallar la compilación nativa:

- **El SDK no puede estar en una ruta con espacios.** Si lo está, Windows la
  acorta a formato 8.3 y clang deja de encontrar su propio runtime: la
  compilación falla con cientos de `undefined symbol` de `std::`. Se resuelve
  con un enlace sin espacios (`mklink /J C:\AndroidSdk "<ruta del SDK>"`) y
  apuntando ahí `sdk.dir` en `android/local.properties`.
- **`GRADLE_USER_HOME` tampoco puede tener espacios**, o falla la tarea
  `JdkImageTransform`.
- **El tope de 260 caracteres por ruta.** Por eso `app/build.gradle` manda los
  archivos objeto de CMake a `C:/cx` con `buildStagingDirectory`. Ese bloque se
  pierde al correr `expo prebuild` y hay que volver a ponerlo.

## 📱 Requisitos

- Android 10 (API 29) o superior.
- Permiso de acceso a fotos y videos: la app lo pide la primera vez. Si lo
  niegas, entra en un modo demo con contenido de prueba.

## 🌸 Pendientes

- Estadísticas de espacio liberado.
- Doble tap para ver en pantalla completa.
- Publicación en tiendas.

## 🔒 Licencia

Todos los derechos reservados. El código está publicado para consulta, no para
reutilizarse: ver [LICENSE](LICENSE).

---

<div align="center">

Hecha con 💗 por **Isabella Arrieta**
[@IsabellaArrieta](https://github.com/IsabellaArrieta)

<sub>Asistencia de código: Claude</sub>

</div>
