// Paleta Snow + THIS: perla fria, berry wine, oliva cristal y champagne.

export const Snow = {
  white: '#FFF9FB',
  pink: '#FAE0E9',
  blue: '#DEEAF8',
  mist: '#F6F8FC',
};

export const Berry = {
  ink: '#56152B',
  cocoa: '#502A27',
  dusty: '#AC6A75',
  glass: '#5E292B',
  wine: '#985357',
  deep: '#2A0B18',
};

export const Olive = {
  400: '#A39F63',
  500: '#7A7634',
  600: '#5D4E24',
};

export const Periwinkle = {
  100: '#EDF3FA',
  200: '#DEEAF8',
  400: '#9DB8DE',
  500: '#7C9CC4',
  600: '#5F7FA8',
};

export const Champagne = {
  100: '#F6EEE6',
  200: '#E2CBB7',
  300: '#CFB29A',
};

export const Plum = {
  100: '#F3E8F1',
  300: '#D2A6C6',
  400: '#B8649F',
  500: '#8E4A7E',
  600: '#6E2F60',
  700: '#5B2A52',
};

// Compat: nombres legacy remapeados a Snow+THIS para no romper imports.
export const Indigo = {
  50: '#FFF7FA',
  100: '#FBE9EE',
  200: '#F3D2DF',
  400: '#AC6A75',
  600: '#56152B',
  800: '#3D1022',
  900: '#2A0B18',
};

// Rosas nieve (fondos suaves / acentos delicados).
export const Rose = {
  400: '#FAE0E9',
  500: '#F3D7E1',
  600: '#EBC6D3',
  700: '#D89DB2',
  800: '#C9859B',
};

export const Semantic = {
  success: '#5F7FA8',
  successLight: '#9DB8DE',
  danger: '#8C2742',
  dangerLight: '#AC6A75',
  amber: '#C48A9A',
  amberLight: '#E2CBB7',
};

export type Scheme = {
  primary: string;
  primaryLight: string;
  onPrimary: string;
  background: string;
  backgroundMid: string;
  backgroundEnd: string;
  surface: string;
  onSurface: string;
  onSurfaceVariant: string;
  border: string;
};

export const light: Scheme = {
  primary: Indigo[600],
  primaryLight: Indigo[400],
  onPrimary: '#FFF7FA',
  background: '#FFE9F1',
  backgroundMid: '#F5CADD',
  backgroundEnd: '#DCE9FA',
  surface: '#FFF8FA',
  onSurface: '#2F1A0F',
  onSurfaceVariant: '#5A4450',
  border: 'rgba(86,21,43,0.12)',
};

export const dark: Scheme = {
  primary: '#E2CBB7',
  primaryLight: '#CFB29A',
  onPrimary: '#2A0B18',
  background: '#2A0B1B',
  backgroundMid: '#3A1026',
  backgroundEnd: '#220A16',
  surface: '#3A1828',
  onSurface: '#FFF5F8',
  onSurfaceVariant: '#E8D3C4',
  border: 'rgba(255,220,232,0.20)',
};

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };
