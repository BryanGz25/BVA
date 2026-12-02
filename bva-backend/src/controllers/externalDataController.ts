import type { Request, Response } from 'express'
import { getExchangeRate, getWeatherAt } from '../services/externalData.js'
import { HttpError } from '../utils/httpError.js'

/** Límites aproximados de Costa Rica continental, con algo de margen en las costas. */
const CR_BOUNDS = { latMin: 7.9, latMax: 11.3, lonMin: -86.0, lonMax: -82.5 }

const unavailable = () => new HttpError(503, 'La fuente externa no responde en este momento. Intente más tarde.')

/** Número de la query dentro de un rango; si no, 400. */
function coordinate(value: unknown, label: string, min: number, max: number): number {
  const parsed = typeof value === 'string' && /^-?\d{1,3}(\.\d{1,6})?$/.test(value) ? Number(value) : Number.NaN
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) throw new HttpError(400, `${label}: debe ser una coordenada de Costa Rica`)
  return parsed
}

/**
 * GET /api/fx/bccr — tipo de cambio de referencia del BCCR (compra y venta) del día.
 * Viene de la caché de una hora; la fuente tiene 5 s de tiempo límite y un reintento (RNF-05).
 */
export async function exchangeRate(_req: Request, res: Response): Promise<void> {
  try {
    res.json({ rate: await getExchangeRate() })
  } catch {
    throw unavailable()
  }
}

/** GET /api/weather?lat=10.47&lon=-84.64 — pronóstico de 3 días en un punto de Costa Rica (empresas de turismo). */
export async function weather(req: Request, res: Response): Promise<void> {
  const lat = coordinate(req.query.lat, 'Latitud', CR_BOUNDS.latMin, CR_BOUNDS.latMax)
  const lon = coordinate(req.query.lon, 'Longitud', CR_BOUNDS.lonMin, CR_BOUNDS.lonMax)
  try {
    res.json({ weather: await getWeatherAt(lat, lon, 3) })
  } catch {
    throw unavailable()
  }
}
