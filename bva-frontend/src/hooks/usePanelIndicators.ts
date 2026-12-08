import { computed, signal } from '@angular/core'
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
  const spotId = signal<string>(SPOTS[0].id)
  const spot = computed(() => SPOTS.find((s) => s.id === spotId()) ?? SPOTS[0])
  return { ...useResource((signal) => fetchWeather(spot().lat, spot().lon, signal)), spotId, setSpotId: (id: string) => spotId.set(id) }
}
