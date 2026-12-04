import type { Request, Response } from 'express'
import { getExchangeRate, getWeatherAt } from '../services/externalData.js'
import { HttpError } from '../utils/httpError.js'
import { validatedQuery } from '../middlewares/validateRequest.js'
import type { weatherSchema } from '../validators/externalData.js'

const unavailable = () => new HttpError(503, 'La fuente externa no responde en este momento. Intente más tarde.')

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
export async function weather(_req: Request, res: Response): Promise<void> {
  const { lat, lon } = validatedQuery<typeof weatherSchema>(res)
  try {
    res.json({ weather: await getWeatherAt(lat, lon, 3) })
  } catch {
    throw unavailable()
  }
}
