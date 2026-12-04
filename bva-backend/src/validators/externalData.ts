/** Consultas a fuentes externas (clima): solo puntos dentro de Costa Rica. */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { HttpError } from '../utils/httpError.js'

/** Límites aproximados de Costa Rica continental, con algo de margen en las costas. */
const CR_BOUNDS = { latMin: 7.9, latMax: 11.3, lonMin: -86.0, lonMax: -82.5 }

const coordinate =
  (label: string, min: number, max: number): FieldRule<number> =>
  (value) => {
    const parsed = typeof value === 'string' && /^-?\d{1,3}(\.\d{1,6})?$/.test(value) ? Number(value) : Number.NaN
    if (!Number.isFinite(parsed) || parsed < min || parsed > max) throw new HttpError(400, `${label}: debe ser una coordenada de Costa Rica`)
    return parsed
  }

/** GET /weather?lat=10.47&lon=-84.64 */
export const weatherSchema = {
  lat: coordinate('Latitud', CR_BOUNDS.latMin, CR_BOUNDS.latMax),
  lon: coordinate('Longitud', CR_BOUNDS.lonMin, CR_BOUNDS.lonMax),
}
