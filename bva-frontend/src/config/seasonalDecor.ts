import type { Season } from '../utils/seasons'

/** Qué cuelga del hilo de la guirnalda. */
export type GarlandShape = 'pennants' | 'lights' | 'hearts' | 'flowers' | 'stars' | 'pumpkins'
/** Qué cae despacio por la pantalla. */
export type ParticleShape = 'snow' | 'confetti' | 'heart' | 'petal' | 'leaf'

/** Un color con su brillo y su sombra: con los tres se dibuja el volumen (vidrio, tela, metal). */
export type Tone = { light: string; main: string; dark: string }

export type SeasonStyle = {
  shape: GarlandShape
  /** Tonos de los adornos, en orden (se repiten a lo ancho). */
  tones: readonly Tone[]
  /** Hilo o cordón del que cuelgan: color de base y de la torsión. */
  wire: { main: string; twist: string }
  /** Alto de la guirnalda en px (los adornos que cuelgan de hilos largos piden más). */
  height: number
  particle: ParticleShape
  particleColors: readonly string[]
}

const tone = (light: string, main: string, dark: string): Tone => ({ light, main, dark })

/** Oro y plata metálicos, para las estrellas de Año nuevo. */
const GOLD = tone('#FFF4C2', '#E7B422', '#8A5A00')
const SILVER = tone('#FFFFFF', '#C4C7CF', '#5B606B')

/**
 * Cómo se ve cada festividad. Los tonos van de claro a oscuro para que cada adorno tenga luz y
 * sombra; los colores de la bandera son los oficiales de Costa Rica.
 */
export const SEASON_STYLES: Record<Season, SeasonStyle> = {
  patrias: {
    shape: 'pennants',
    tones: [tone('#3A63C4', '#002B7F', '#001A4D'), tone('#FFFFFF', '#F4F4F5', '#C9CBD1'), tone('#F04452', '#CE1126', '#8A0B19')],
    wire: { main: '#E8DCC0', twist: '#A8936A' },
    height: 58,
    particle: 'confetti',
    particleColors: ['#002B7F', '#CE1126', '#FFFFFF'],
  },
  navidad: {
    shape: 'lights',
    tones: [tone('#FFB3B3', '#E5262E', '#7F0D12'), tone('#B7F7C4', '#1FA24A', '#0B4F22'), tone('#FFF1B8', '#F6B210', '#8A5A00'), tone('#BFD5FF', '#2F6BFF', '#0B2A80')],
    wire: { main: '#123524', twist: '#2D5A3F' },
    height: 50,
    particle: 'snow',
    particleColors: ['#FFFFFF', '#E0ECFF', '#C7DBFF'],
  },
  anio_nuevo: {
    shape: 'stars',
    tones: [GOLD, SILVER, GOLD, tone('#9DB4FF', '#2F5BFF', '#13308F')],
    wire: { main: '#C9A23A', twist: '#8A6A12' },
    height: 72,
    particle: 'confetti',
    particleColors: ['#E7B422', '#F4F4F5', '#2F5BFF', '#FFE08A'],
  },
  san_valentin: {
    shape: 'hearts',
    tones: [tone('#FF8FA3', '#E11D48', '#7A0A26'), tone('#FFD1E3', '#F472B6', '#9D2766'), tone('#FF6B81', '#BE123C', '#5C0719')],
    wire: { main: '#F3C6D3', twist: '#C98AA0' },
    height: 62,
    particle: 'heart',
    particleColors: ['#F43F5E', '#F9A8D4', '#E11D48'],
  },
  dia_madre: {
    shape: 'flowers',
    tones: [tone('#FFD6EA', '#EC4899', '#9D174D'), tone('#EBD9FF', '#A855F7', '#5B21B6'), tone('#FFE2C7', '#FB923C', '#9A3412'), tone('#FFE4E6', '#FB7185', '#9F1239')],
    wire: { main: '#3F7D3A', twist: '#25521F' },
    height: 62,
    particle: 'petal',
    particleColors: ['#F9A8D4', '#E9D5FF', '#FBCFE8', '#FED7AA'],
  },
  halloween: {
    shape: 'pumpkins',
    tones: [tone('#FFB061', '#EA580C', '#7C2D12'), tone('#FFC27A', '#F97316', '#8A3410')],
    wire: { main: '#1C1917', twist: '#44403C' },
    height: 70,
    particle: 'leaf',
    particleColors: ['#EA580C', '#B45309', '#7C2D12', '#A16207'],
  },
}

/**
 * Partículas: posición, retraso, duración, tamaño y profundidad fijos (sin azar: igual en cada
 * visita). Las lejanas son más pequeñas, más tenues y algo desenfocadas, como en una foto.
 */
export const PARTICLES: readonly { left: number; delay: number; duration: number; size: number; far: boolean }[] = [
  { left: 3, delay: 0, duration: 16, size: 16, far: false },
  { left: 11, delay: 6, duration: 22, size: 9, far: true },
  { left: 19, delay: 2, duration: 15, size: 18, far: false },
  { left: 27, delay: 9, duration: 24, size: 10, far: true },
  { left: 36, delay: 4, duration: 17, size: 14, far: false },
  { left: 44, delay: 11, duration: 23, size: 8, far: true },
  { left: 52, delay: 1, duration: 16, size: 17, far: false },
  { left: 61, delay: 7, duration: 21, size: 10, far: true },
  { left: 69, delay: 3, duration: 18, size: 15, far: false },
  { left: 77, delay: 10, duration: 25, size: 9, far: true },
  { left: 86, delay: 5, duration: 15, size: 18, far: false },
  { left: 94, delay: 8, duration: 22, size: 10, far: true },
]
