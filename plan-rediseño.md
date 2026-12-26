# Plan de Rediseño: SwipeClean — Dreamy Playful Premium

## Tareas

- [ ] **1. Header & Branding**
  - [ ] Implementar avatar perla circular y estructura de header con botones flotantes.
  - [ ] Ajustar tipografía del titular "Una galería más ligera...".

- [ ] **2. Progress Card**
  - [ ] Crear componente `ProgressCard` con el indicador circular (simulado con `react-native-svg` o CSS/View).
  - [ ] Implementar disposición lado a lado: contador circular (izq) y estadísticas de progreso (der).

- [ ] **3. Grid de Acceso**
  - [ ] Reemplazar las `OptionCard` verticales por un grid de 2 columnas.
  - [ ] Integrar las nuevas ilustraciones 3D (Fotos/Videos) en las cards.

- [ ] **4. Refinamiento Dark Mode**
  - [ ] Validar variables de color en `ThemeContext` y `tokens.ts`.
  - [ ] Asegurar que el Glassmorphism responda correctamente al modo oscuro.

- [ ] **5. Performance & Cleanup**
  - [ ] Verificar limpieza de memoria en navegaciones.
  - [ ] Validar frame rate en el grid.

---

### Reporte de estado actual:
*   **Diseño estructural:** Pendiente migración a layout interactivo (Header + Progress + Grid).
*   **Tokens:** Paleta Lavender/Pink aplicada.
*   **Estabilidad:** Memory leaks en `VideoCard` han sido mitigados.
