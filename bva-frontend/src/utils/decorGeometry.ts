/** Geometría de la decoración de temporada (funciones puras, en px). */

/** Largo dibujado de la guirnalda: aun reducida al 80 % (bajo el menú) cubre pantallas de casi 3000 px; el resto se recorta. */
export const GARLAND_LENGTH = 3700

/** Altura del hilo en x: cuelga en curvas de largo `period` que bajan `sag` px desde `top`. */
export function wireY(x: number, period: number, sag: number, top = 3): number {
  const u = (((x % period) + period) % period) / period
  return top + 4 * sag * u * (1 - u)
}

/** Inclinación del hilo en x, en grados: los banderines siguen la curva como en la tela real. */
export function wireAngle(x: number, period: number, sag: number): number {
  const u = (((x % period) + period) % period) / period
  return (Math.atan((4 * sag * (1 - 2 * u)) / period) * 180) / Math.PI
}

/** El trazo SVG del hilo completo, una curva por tramo (coincide con `wireY`). */
export function wirePath(length: number, period: number, sag: number, top = 3): string {
  let d = `M0 ${top}`
  for (let x = 0; x < length; x += period) d += ` Q${x + period / 2} ${top + 2 * sag} ${x + period} ${top}`
  return d
}

/** Dónde cuelga cada adorno: uno cada `spacing` px, empezando a media separación. */
export function spots(length: number, spacing: number): number[] {
  return Array.from({ length: Math.ceil(length / spacing) }, (_, i) => spacing / 2 + i * spacing)
}

type Point = readonly [number, number]

/**
 * Las 10 facetas de una estrella de 5 puntas de radio `r` (centro en 0,0): cada punta se parte en
 * una cara clara y una oscura, como el metal doblado de un adorno de verdad.
 */
export function starFacets(r: number): { light: string; dark: string }[] {
  const at = (deg: number, radius: number): Point => [Math.cos((deg * Math.PI) / 180) * radius, Math.sin((deg * Math.PI) / 180) * radius]
  const pts = (...p: Point[]) => ['0,0', ...p.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`)].join(' ')
  return Array.from({ length: 5 }, (_, k) => {
    const tip = at(-90 + 72 * k, r)
    const before = at(-90 + 72 * k - 36, r * 0.42)
    const after = at(-90 + 72 * k + 36, r * 0.42)
    return { light: pts(before, tip), dark: pts(tip, after) }
  })
}
