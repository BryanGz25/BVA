import type { Season } from '../utils/seasons'

/** Forma de los adornos que cuelgan del hilo de la guirnalda. */
export type GarlandShape = 'pennants' | 'lights' | 'hearts' | 'flowers' | 'stars' | 'pumpkins'

export type SeasonStyle = {
  shape: GarlandShape
  /** Colores de los adornos, en orden (se repiten a lo ancho). */
  colors: readonly string[]
  /** Color del hilo. */
  string: string
  /** Lo que cae despacio por la pantalla (un carácter) y sus colores. */
  particle: string
  particleColors: readonly string[]
}

/**
 * Cómo se ve cada festividad. Colores con contraste suficiente sobre fondo claro y oscuro; el
 * blanco de la bandera lleva borde para no perderse sobre un fondo blanco.
 */
export const SEASON_STYLES: Record<Season, SeasonStyle> = {
  // Bandera de Costa Rica: azul, blanco y rojo, con confeti de los mismos colores.
  patrias: { shape: 'pennants', colors: ['#002B7F', '#FFFFFF', '#CE1126'], string: '#6B7280', particle: '■', particleColors: ['#002B7F', '#CE1126', '#9CA3AF'] },
  navidad: { shape: 'lights', colors: ['#E11D48', '#16A34A', '#F59E0B', '#2563EB'], string: '#14532D', particle: '❄', particleColors: ['#93C5FD', '#BFDBFE', '#60A5FA'] },
  anio_nuevo: { shape: 'stars', colors: ['#EAB308', '#A1A1AA', '#2F5BFF'], string: '#A16207', particle: '✦', particleColors: ['#EAB308', '#A1A1AA', '#2F5BFF'] },
  san_valentin: { shape: 'hearts', colors: ['#E11D48', '#F472B6', '#BE123C'], string: '#9F1239', particle: '♥', particleColors: ['#F43F5E', '#F9A8D4', '#E11D48'] },
  dia_madre: { shape: 'flowers', colors: ['#EC4899', '#A855F7', '#F97316'], string: '#15803D', particle: '✿', particleColors: ['#F472B6', '#C084FC', '#FDBA74'] },
  halloween: { shape: 'pumpkins', colors: ['#EA580C', '#C2410C'], string: '#1F2937', particle: '✦', particleColors: ['#F97316', '#A78BFA', '#FB923C'] },
}

/** Partículas: posición, retraso, duración y tamaño fijos (sin azar: igual en cada visita). */
export const PARTICLES: readonly { left: number; delay: number; duration: number; size: number }[] = [
  { left: 3, delay: 0, duration: 14, size: 14 },
  { left: 11, delay: 6, duration: 17, size: 10 },
  { left: 19, delay: 2, duration: 13, size: 16 },
  { left: 27, delay: 9, duration: 18, size: 11 },
  { left: 36, delay: 4, duration: 15, size: 13 },
  { left: 44, delay: 11, duration: 19, size: 10 },
  { left: 52, delay: 1, duration: 14, size: 15 },
  { left: 61, delay: 7, duration: 16, size: 12 },
  { left: 69, delay: 3, duration: 18, size: 14 },
  { left: 77, delay: 10, duration: 13, size: 10 },
  { left: 86, delay: 5, duration: 17, size: 16 },
  { left: 94, delay: 8, duration: 15, size: 12 },
]
