# Arquitectura de SwipeClean

```mermaid
graph TD
    App["RootLayout (_layout.tsx)"] --> Theme["ThemeProvider (ThemeContext.tsx)"]
    Theme --> Nav["Nav & Blobs (Blobs.tsx)"]
    Nav --> Router["Expo Router (app/)"]
    
    Router --> Home["Home (app/index.tsx)"]
    Router --> Swipe["Swipe (app/swipe/[type].tsx)"]
    Router --> Stats["Stats (app/stats.tsx)"]
    Router --> Trash["Trash (app/trash.tsx)"]
    Router --> Info["Info (app/info.tsx)"]
    Router --> Settings["Settings (app/settings.tsx)"]

    Home --> Glass["Glass Component (components/Glass.tsx)"]
    Swipe --> Glass
    Stats --> Glass
    Trash --> Glass
```

## Índice de Módulos

| Módulo / Archivo | Descripción | Referencia |
| ------------------ | ------------- | ------------ |
| [mobile/src/app/_layout.tsx](mobile/src/app/_layout.tsx) | Contenedor principal, StatusBar y proveedor de temas | [mobile/src/app/_layout.tsx:1](mobile/src/app/_layout.tsx#L1) |
| [mobile/src/theme/ThemeContext.tsx](mobile/src/theme/ThemeContext.tsx) | Estado global del tema claro/oscuro y persistencia en AsyncStorage | [mobile/src/theme/ThemeContext.tsx:1](mobile/src/theme/ThemeContext.tsx#L1) |
| [mobile/src/theme/tokens.ts](mobile/src/theme/tokens.ts) | Definición de paletas (Indigo, Rose, Semantic) y esquemas light/dark | [mobile/src/theme/tokens.ts:1](mobile/src/theme/tokens.ts#L1) |
| [mobile/src/components/Glass.tsx](mobile/src/components/Glass.tsx) | Componente visual de tarjeta translúcida | [mobile/src/components/Glass.tsx:1](mobile/src/components/Glass.tsx#L1) |
| [mobile/src/components/Blobs.tsx](mobile/src/components/Blobs.tsx) | Manchas de fondo animadas (Aurora blobs) | [mobile/src/components/Blobs.tsx:1](mobile/src/components/Blobs.tsx#L1) |
| [mobile/src/app/index.tsx](mobile/src/app/index.tsx) | Pantalla principal de inicio | [mobile/src/app/index.tsx:1](mobile/src/app/index.tsx#L1) |
