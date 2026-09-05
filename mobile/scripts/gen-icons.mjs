// Genera los íconos de la app. Correr: node scripts/gen-icons.mjs
//
// Diseño "aurora": el mismo fondo lechoso con manchas de color que usa la app,
// con una tarjeta de cristal y el check encima.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = (p) => {
  const full = resolve(root, p);
  mkdirSync(dirname(full), { recursive: true });
  return full;
};

const INDIGO = '#6366F1';
const ROSE = '#f4788f';
const VIOLET = '#7C6BF5';
const AMBER = '#F59E0B';
const CREAM = '#FFF7FA';

// Mancha radial suave, igual que las del fondo de la app.
const blob = (id, color) => `
  <radialGradient id="${id}" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="${color}" stop-opacity="0.95"/>
    <stop offset="45%" stop-color="${color}" stop-opacity="0.45"/>
    <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
  </radialGradient>`;

const defs = `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${CREAM}"/>
      <stop offset="55%" stop-color="#FBE9F2"/>
      <stop offset="100%" stop-color="#F3D9E9"/>
    </linearGradient>
    ${blob('b1', ROSE)}${blob('b2', VIOLET)}${blob('b3', AMBER)}
  </defs>`;

const aurora = `
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <circle cx="250" cy="220" r="340" fill="url(#b1)"/>
  <circle cx="830" cy="320" r="310" fill="url(#b2)"/>
  <circle cx="560" cy="890" r="330" fill="url(#b3)"/>`;

// Tarjeta de cristal + check. s = escala respecto al centro del lienzo.
const glyph = (s) => `
  <g transform="translate(512 512) scale(${s}) translate(-512 -512)">
    <g transform="rotate(-10 512 512)">
      <rect x="322" y="262" width="380" height="500" rx="56"
            fill="rgba(255,255,255,0.5)" stroke="rgba(255,255,255,0.98)" stroke-width="9"/>
      <path d="M420 520 l64 68 l124 -150" fill="none" stroke="${INDIGO}"
            stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </g>`;

// Versión de un solo color para el ícono temático de Android: el sistema toma
// solo la silueta y la pinta con el color del tema del usuario.
const mono = (s) => `
  <g transform="translate(512 512) scale(${s}) translate(-512 -512)">
    <g transform="rotate(-10 512 512)">
      <rect x="322" y="262" width="380" height="500" rx="56"
            fill="none" stroke="#FFFFFF" stroke-width="34"/>
      <path d="M420 520 l64 68 l124 -150" fill="none" stroke="#FFFFFF"
            stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </g>`;

const svg = (inner, size = 1024) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
     ${defs}${inner}
   </svg>`;

const jobs = [
  // Ícono completo.
  [svg(aurora + glyph(1)), 'assets/images/icon.png', 1024],
  // Foreground del adaptive icon: solo el glifo en la zona segura (~66%
  // central), porque Android recorta los bordes con la máscara del sistema.
  [svg(glyph(0.66)), 'assets/images/android-icon-foreground.png', 1024],
  [svg(mono(0.66)), 'assets/images/android-icon-monochrome.png', 1024],
  // Arranque: solo el glifo sobre transparente. En Android 12+ el sistema manda
  // en esta pantalla y solo admite un color de fondo plano y un ícono centrado
  // (nada de imagen a pantalla completa), así que el fondo se pinta con el tono
  // medio del ícono en app.json y el logo queda flotando encima, sin bordes.
  [svg(glyph(0.62), 512), 'assets/images/splash-icon.png', 512],
  [svg(glyph(0.62), 512), 'assets/images/favicon.png', 196],
];

for (const [markup, path, size] of jobs) {
  await sharp(Buffer.from(markup)).resize(size, size).png().toFile(out(path));
  console.log('✓', path);
}

// Fondo del adaptive icon: la aurora sin el glifo, que el sistema recorta.
await sharp(Buffer.from(svg(aurora)))
  .resize(1024, 1024)
  .png()
  .toFile(out('assets/images/android-icon-background.png'));
console.log('✓ assets/images/android-icon-background.png');
