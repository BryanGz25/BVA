import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/** Caja con esquinas redondeadas (equivale al RoundedBox de drei: radio y suavidad en segmentos). */
export const roundedBox = (width: number, height: number, depth: number, radius: number, smoothness: number) =>
  new RoundedBoxGeometry(width, height, depth, smoothness, radius)
