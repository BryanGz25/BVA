/** Trazos SVG de los adornos de temporada (centro arriba en 0,0, donde cuelgan del hilo). */

/** Banderín: tela en punta con la punta redondeada. */
export const FLAG_PATH = 'M-18 0 L18 0 L1.4 41 Q0 44 -1.4 41 Z'
/** Bombillo navideño (forma C9) y su reflejo. */
export const BULB_PATH = 'M-3.4 6C-8 10.5-7.4 17.8 0 25C7.4 17.8 8 10.5 3.4 6Z'
export const BULB_SHINE = 'M-2.3 9.5C-4 12.5-3.8 16-2 19'
export const HEART_PATH = 'M0 5C0 1-3.6-2-7-2C-11-2-13 1.5-13 4.8C-13 10.6-6 14.6 0 20C6 14.6 13 10.6 13 4.8C13 1.5 11-2 7-2C3.6-2 0 1 0 5Z'
export const PETAL_PATH = 'M0 0C-4.6-2.8-5-9.6 0-12.5C5-9.6 4.6-2.8 0 0Z'
export const LEAF_PATH = 'M0 0C3-4.4 9.5-4.6 13 0C9.5 4.6 3 4.4 0 0Z'
export const SPARKLE_PATH = 'M0-5L1 -1 5 0 1 1 0 5-1 1-5 0-1-1Z'
export const PUMPKIN_FACE =
  'M-6-1.5L-3.2-4.5-1.4-0.8ZM6-1.5L3.2-4.5 1.4-0.8ZM-6.5 3.5L-4 5.4-2 3.8 0 5.6 2 3.8 4 5.4 6.5 3.5 4 7.6 0 8.6-4 7.6Z'
export const PUMPKIN_STEM = 'M0-8C0-11 1.5-13.5 4-14.5'
/** Gajos de la calabaza: de afuera hacia adentro, para que el del centro quede delante. */
export const PUMPKIN_LOBES = [
  { cx: -9, rx: 5.5, ry: 9 },
  { cx: 9, rx: 5.5, ry: 9 },
  { cx: -4.5, rx: 6.5, ry: 9 },
  { cx: 4.5, rx: 6.5, ry: 9 },
  { cx: 0, rx: 6.5, ry: 10 },
] as const
/** Ángulos de los 5 pétalos de una flor. */
export const PETAL_ANGLES = [0, 72, 144, 216, 288] as const
/** Franjas de la bandera de Costa Rica sobre el banderín: [y, alto, tono (0 azul, 1 blanco, 2 rojo)]. */
export const FLAG_STRIPES = [
  [0, 7.3, 0],
  [7.3, 7.3, 1],
  [14.6, 14.6, 2],
  [29.2, 7.3, 1],
  [36.5, 8, 0],
] as const
/** Margarita: pétalo largo y delgado, repetido en 12 ángulos. */
export const DAISY_PETAL = 'M0 0C-2-3-2.2-10 0-12.5C2.2-10 2-3 0 0Z'
export const DAISY_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330] as const
/** Rosa vista de frente: pétalos externos y espiral del centro. */
/** Rosa: pétalo ancho y redondo (5 alrededor) y el botón cerrado del centro. */
export const ROSE_PETAL = 'M0 0C-7.5-1.5-9-10.5 0-12C9-10.5 7.5-1.5 0 0Z'
export const ROSE_SWIRL = 'M0-1C1.6-1 2 1 0.8 2C-1 3.2-3.4 1.4-3-1C-2.6-3.6 1-4.6 3.2-3C5.4-1.4 5.2 2.4 2.8 4.2'
