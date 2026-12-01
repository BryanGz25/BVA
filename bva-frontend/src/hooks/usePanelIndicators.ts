import { useCallback, useState } from 'react'
import { useResource } from './useResource'
import { fetchExchangeRate, fetchWeather } from '../services/panelExtrasService'
import { panelExtras } from '../content/es'

const SPOTS = panelExtras.indicators.spots

/** Tipo de cambio de compra y venta del día (BCCR). */
export function useExchangeRate() {
  return useResource(fetchExchangeRate)
}

/** Pronóstico de la zona elegida (empresas de turismo). */
export function useSpotWeather() {
  const [spotId, setSpotId] = useState<string>(SPOTS[0].id)
  const spot = SPOTS.find((s) => s.id === spotId) ?? SPOTS[0]
  const fetcher = useCallback((signal: AbortSignal) => fetchWeather(spot.lat, spot.lon, signal), [spot])
  return { ...useResource(fetcher), spotId, setSpotId }
}
