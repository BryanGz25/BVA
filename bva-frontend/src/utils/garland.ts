/** Armado de la guirnalda de temporada (funciones puras): tramo, adornos y sus variaciones. */
import { GARLAND_LENGTH, spots, starFacets, wireAngle, wirePath, wireY } from './decorGeometry'
import type { GarlandShape, Pennant, SeasonStyle, Tone } from '../config/seasonalDecor'

/**
 * Cómo se arma cada guirnalda: separación entre adornos, largo y caída de cada curva del hilo,
 * grosor del hilo, si lleva torsión (cordón) y si el adorno sigue la inclinación del hilo.
 */
export const GARLAND_LAYOUT: Record<GarlandShape, { spacing: number; period: number; sag: number; width: number; twist: boolean; tilt: boolean }> = {
  lights: { spacing: 42, period: 168, sag: 7, width: 1.7, twist: true, tilt: false },
  pennants: { spacing: 40, period: 240, sag: 9, width: 2.4, twist: true, tilt: true },
  // Hilo de escarcha dorada: más grueso y con torsión.
  stars: { spacing: 56, period: 280, sag: 5, width: 1.6, twist: true, tilt: false },
  hearts: { spacing: 46, period: 230, sag: 6, width: 1, twist: false, tilt: false },
  flowers: { spacing: 50, period: 200, sag: 14, width: 2.2, twist: true, tilt: false },
  pumpkins: { spacing: 62, period: 248, sag: 7, width: 1.3, twist: false, tilt: false },
  ties: { spacing: 54, period: 216, sag: 6, width: 1.1, twist: false, tilt: false },
  tags: { spacing: 52, period: 208, sag: 6, width: 1, twist: false, tilt: false },
}

/** Retraso negativo escalonado: cada adorno se mueve a su ritmo (nunca todos a la vez). */
export const stagger = (i: number, cycle: number) => `-${((i * 0.73) % cycle).toFixed(2)}s`

/** Largo del hilo de cada adorno colgante: varía para que no se vean en fila. */
const DROPS = [8, 22, 14, 28, 17, 11]

/** Lo que dicen las etiquetas de Black Friday. */
const TAG_TEXTS = ['%', '-50%', '2x1', '-30%']

/** Todo lo que un adorno necesita para dibujarse (posición, tono y sus variaciones). */
export type OrnamentView = {
  i: number
  k: number
  tone: Tone
  transform: string
  flagDelay: string
  glowDelay: string
  twinkleDelay: string
  drop: number
  lightRotate: string
  star: { r: number; y: number; facets: { light: string; dark: string }[]; rotate: string; sparkle: string | null }
  heart: string
  flower: string
  /** Flor de la enredadera del Día de la Madre: de cinco pétalos, margarita o rosa. */
  flowerKind: 'five' | 'daisy' | 'rose'
  /** Diseño del banderín (bandera o liso), si la festividad los alterna. */
  pennant: Pennant | null
  /** San Valentín: un corazón chico más arriba en el mismo hilo. */
  twinHeart: boolean
  /** Halloween: en vez de calabaza, un murciélago colgando. */
  bat: boolean
  /** Largo del hilo corto de corbatas y etiquetas (son más grandes que el resto). */
  hang: number
  tie: string
  tag: string
  tagText: string
  pumpkin: string
}

function ornament(style: SeasonStyle, x: number, i: number): OrnamentView {
  const { period, sag, tilt } = GARLAND_LAYOUT[style.shape]
  const k = i % style.tones.length
  const angle = tilt ? wireAngle(x, period, sag) : 0
  const drop = DROPS[i % DROPS.length]!
  const r = [13, 9.5, 15, 10.5][i % 4]!
  const hang = Math.round(drop * 0.5) + 2
  return {
    i,
    k,
    tone: style.tones[k]!,
    transform: `translate(${x} ${wireY(x, period, sag).toFixed(2)}) rotate(${angle.toFixed(2)})`,
    flagDelay: stagger(i, 4),
    glowDelay: stagger(i, 2.6),
    twinkleDelay: stagger(i, 1.6),
    drop,
    lightRotate: `rotate(${i % 2 ? 9 : -7}) scale(1.15)`,
    star: { r, y: drop + r, facets: starFacets(r), rotate: `translate(0 ${drop + r}) rotate(${i % 2 ? 8 : -6})`, sparkle: i % 2 === 0 ? `translate(${r + 4} ${drop})` : null },
    heart: `translate(0 ${drop + 2}) scale(${[1, 0.72, 0.86][i % 3]})`,
    flower: `scale(${[1.2, 0.85, 1.05, 0.75][i % 4]}) rotate(${i * 23})`,
    flowerKind: (['rose', 'daisy', 'five', 'rose'] as const)[i % 4]!,
    pennant: style.pennants?.length ? style.pennants[i % style.pennants.length]! : null,
    twinHeart: i % 3 === 1 && drop >= 14,
    bat: i % 4 === 2,
    hang,
    tie: `translate(0 ${hang}) scale(${[1.6, 1.3, 1.45, 1.25][i % 4]})`,
    tag: `translate(0 ${hang}) rotate(${i % 2 ? 8 : -10}) scale(${[1.5, 1.3, 1.4][i % 3]})`,
    tagText: TAG_TEXTS[i % TAG_TEXTS.length]!,
    pumpkin: `translate(0 ${drop + 12}) scale(${i % 2 ? 0.85 : 1})`,
  }
}

/**
 * Un tramo de guirnalda (una curva del hilo con sus adornos) y cuántas veces se repite para cubrir
 * hasta 3000 px; la pantalla recorta lo que sobra, así se adapta a cualquier ancho sin estirarse.
 */
export function garlandSegment(style: SeasonStyle) {
  const layout = GARLAND_LAYOUT[style.shape]
  return {
    ...layout,
    wire: wirePath(layout.period, layout.period, layout.sag),
    ornaments: spots(layout.period, layout.spacing).map((x, i) => ornament(style, x, i)),
    copies: Array.from({ length: Math.ceil(GARLAND_LENGTH / layout.period) }, (_, n) => n * layout.period),
  }
}
