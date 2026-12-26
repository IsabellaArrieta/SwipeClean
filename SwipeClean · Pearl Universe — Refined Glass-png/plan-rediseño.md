# Plan de Rediseño SwipeClean — Dreamy Playful Premium

## Diagnóstico Inicial

**Problemática de performance:**
- Animaciones Reanimated pesadas en SwipeCard y VideoCard
- expo-blur con desenfoque real en Android (dimezisBlurView) es experimental y arrastra contenido superior
- Memory leaks posibles en VideoCard (players que no se liberan correctamente)
- Glassmorphism aplicado indiscriminadamente en muchos componentes

**Arquitectura actual:**
- React Native + TypeScript + Expo
- ThemeContext con modo oscuro/claro (paleta índigo)
- Componentes reutilizables: Glass, CircleIconButton, PillButton, Header
- Navegación basada en pantallas: index, info, stats, gallery, swipe, settings

---

## Fase 1 — Auditoría y Baseline

### Componentes a auditar:
1. **SwipeCard.tsx** — animaciones costosas, borderRadius fijo 28, shadow/elevation
2. **VideoCard.tsx** — múltiples timers, intervales, caché de pósters
3. **Glass.tsx** — expo-blur en todas superficies, intensity=60 por defecto
4. **ThemeContext/tokens.ts** — paleta índigo actual, sin lavender/rosa dreamy
5. **ui.tsx** — PillButton, CircleIconButton con glassmorphism

### Baseline de performance (medir antes):
- Frame rate en scroll del SwipeCard
- Tiempo de carga inicial de la app
- Uso de memoria en modo multitareas

---

## Fase 2 — Nuevo Sistema Visual

### 2.1 Color Palette — Dreamy Playful Premium

Reemplazar paleta índigo por la del diseño brief:

```
PRIMARY:
- Dream Lavender: #B9A4F5
- Soft Lilac: #D5C6FA
- Deep Lavender: #8870D6

SUPPORTING:
- Blush Pink: #F5B9D5
- Soft Rose: #F8D6E6
- Pearl White: #FFF9FD

ACCENTS:
- Icy Blue: #D6E9FA
- Pale Periwinkle: #DDE0FA
- Soft Mint: #D9F1E8
- Warm Cream: #FFF5E9

TEXT:
- Primary: #302B40
- Secondary: #777184
- Muted: #A49CAF
```

### 2.2 Glassmorphism Mejorado

- `backdrop-filter: blur()` solo donde necesario
- Fallback para browsers sin soporte
- Gradientes sutiles en lugar de blur intenso en todas superficies
- Control de contraste para legibilidad sobre superficies translúcidas

### 2.3 Shapes and Geometry

- Radio scale consistente: sm=8, md=12, lg=18, xl=24, pill=999, y nuevo: dreamy=32 para elementos decorativos
- Bordes suaves, cápsulas orgánicas
- Elementos flotantes circulares con iridescencia sutil

### 2.4 Typography

- Familia: Manrope o Inter
- Jerarquía clara: headings expressivos, body altamente readable
- Evitar fuentes excesivamente delgadas

### 2.5 Microinteracciones

- Hover elevation suave (120-180ms)
- Transiciones de card suaves (180-250ms)
- Feedback de botón refinado
- Respeta `prefers-reduced-motion`

---

## Fase 3 — Implementación por Componentes

### 3.1 New tokens.ts — Paleta Dreamy

```typescript
// Nuevo system tokens replacing the indigo/rose port from Android

export const Lavender = {
  50: '#F5F0FE',
  100: '#E9E4F5',
  200: '#D5C6FA',
  300: '#B9A4F5',
  400: '#A88CFA',
  600: '#8870D6',
  800: '#6B5BAC',
};

export const Pink = {
  50: '#FFF9FD',
  100: '#F8D6E6',
  200: '#F5B9D5',
  300: '#F0A3C8',
  400: '#E88CC7',
  600: '#E06BAA',
  800: '#D84A9C',
};

export const Iridescent = {
  light: 'rgba(185, 164, 245, 0.15)',
  medium: 'rgba(185, 164, 245, 0.25)',
  accent: 'rgba(245, 185, 213, 0.3)',
};

// Gradientes definidos
export const gradients = {
  lavenderToPink: 'linear-gradient(135deg, #B9A4F5, #F5B9D5)',
  pearlToIcyBlue: 'linear-gradient(135deg, #FFF9FD, #D6E9FA)',
  softLilacToPeriwinkle: 'linear-gradient(135deg, #D5C6FA, #DDE0FA)',
  pinkToLavender: 'linear-gradient(135deg, #F5B9D5, #B9A4F5)',
};
```

### 3.2 New Glass component — Optimizado

- `blur={false}` por defecto para nitidez de texto
- `intensity` reducido (de 60 a 30-40)
- `tintColor` con lavender/rosa en lugar de blanco puro
- Fallback automático cuando `backdrop-filter` no es compatible

### 3.3 SwipeCard — Performance fixes

- Reducir shadow/elevation de 8 a 4
- `borderRadius` variable según contexto (no fijo 28)
- Animaciones con duration reducido (260ms → 180ms)
- `flying` lock más estricto para evitar saltos de frame
- Usar `transform: translate` en lugar de modificar `backgroundColor` cuando sea posible

### 3.4 VideoCard — Memory leak fixes

- Limpiar players en `useEffect` cleanup
- Reducir timers (DWELL_MS de 150ms a 100ms)
- `cachedPoster` más eficiente
- `onFirstFrameRender` con setTimeout optimizado
- Video player solo cuando `armed` es true

### 3.5 Componentes UI — Rediseño visual

- **PillButton**: glass con tint lavender/rosa, shadow sutil
- **CircleIconButton**: glass radius 20, iridescent border opcional
- **Header**: fondo glassmorphism ligero, typography con la nueva familia
- **Todos los componentes**: border radius consistente usando nuevo scale

---

## Fase 4 — Refactoring de Pantallas

### index.tsx — Dashboard principal

- Aplicar nueva paleta de fondo
- Glassmorphism en cards principales
- Layout responsive con las nuevas breakpoints
- Microinteracciones en hover/focus

### stats.tsx — Estadísticas

- Cards con glass mejorado
- Gradientes iridescentes sutiles
- Tipografía jerárquica con la nueva escala

### swipe/ — Navegación swipe

- SwipeCard con performance optimizada
- Botones de acción rediseñados
- Estados de vacío y loading con personalidad

### settings.tsx — Configuración

- Theme toggle con nuevo diseño
- Información de la app con glassmorphism
- Acciones secundarias con PillButton rediseñado

---

## Fase 5 — Validación y Performance

### Checks a ejecutar:
1. **TypeScript**: `npx tsc --noEmit`
2. **Lint**: `npx eslint .`
3. **Tests**: `npm test` (solo los críticos)
4. **Build de producción**: `npx expo build:android`
5. **Frame rate test**: Grabar scroll del SwipeCard y verificar 60fps
6. **Memory test**: Abrir/cerrar videos y verificar sin memory leak

### Métricas de éxito:
- Frame rate estable en 60fps durante swipe
- Tiempo de carga inicial < 2s
- Uso de memoria estable al navegar entre videos
- No más "trabe" después de 5-10 min de uso
- `prefers-reduced-motion` respeta y desactiva animaciones

---

## Riesgos Técnicos Identificados

1. **expo-blur en Android experimental**: El desenfoque real arrastra contenido. Solución: `blur={false}` para textos, usar solo para elementos puramente decorativos.

2. **Memory leaks en VideoCard**: Los players de video no se limpian correctamente. Solución: cleanup exhaustivo en useEffect, keys únicas por uri.

3. **Shadows y elevación en muchas capas**: Efecto "pesado" visual y de performance. Solución: reducir a shadowLevel 2-3 máximo, usar elevation en lugar de box-shadow cuando sea posible.

4. **Reanimated worklets**: Necesitan ser puros (no capturar variables externas). Revisar todas las interpolaciones.

5. **Gradientes extensos**: Múltiples `linear-gradient` pueden renderizarse lento en móviles. Limitación a max 2 gradientes por pantalla y usarlos solo en fondos/decoration, no en contenido.

---

## Migration Path

1. **Step 1**: Nueva tokens.ts sin romper cambios API existentes
2. **Step 2**: Nuevo Glass component con fallback
3. **Step 3**: Refactor SwipeCard con performance fixes (sin cambiar comportamiento visible)
4. **Step 4**: Refactor VideoCard con memory leak fixes
5. **Step 5**: Actualizar componentes UI (PillButton, CircleIconButton, Header)
6. **Step 6**: Aplicar a pantallas principales index.tsx y stats.tsx
7. **Step 7**: Validación completa y optimización final

Cada step debe pasar `npx expo start -c` para verificar que no hay errores de build y que la app sigue funcionando con la nueva identidad visual.