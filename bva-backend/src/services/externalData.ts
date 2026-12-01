import type { ExchangeRate, WeatherReport } from 'bva-agents'

/**
 * Fuentes públicas que usan los agentes. Solo se envía lo indispensable (el nombre de un lugar),
 * nunca datos de la empresa ni de sus clientes. Ninguna necesita llave.
 *   - Tipo de cambio: API pública de Hacienda, que publica el tipo de referencia del BCCR.
 *   - Clima: Open-Meteo (geocodificación y pronóstico), limitado a Costa Rica.
 */
const EXCHANGE_URL = 'https://api.hacienda.go.cr/indicadores/tc/dolar'
const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
/** RNF-05: cada consulta espera como máximo 5 s y se reintenta una vez si falla. */
const TIMEOUT_MS = 5_000
const RETRIES = 1
const RATE_TTL_MS = 60 * 60 * 1000
const WEATHER_TTL_MS = 30 * 60 * 1000

let doFetch: typeof fetch = (...args) => fetch(...args)
const cache = new Map<string, { expires: number; value: unknown }>()

/** Solo para pruebas: reemplaza fetch y limpia la caché. */
export function setExternalFetchForTests(fake: typeof fetch | null): void {
  doFetch = fake ?? ((...args) => fetch(...args))
  cache.clear()
}

async function fetchOnce(url: string): Promise<unknown> {
  const response = await doFetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!response.ok) throw new Error(`Fuente externa respondió ${response.status}`)
  return response.json()
}

/** GET con tiempo límite y un reintento (red caída, tiempo agotado o error del proveedor). */
async function getJson(url: string): Promise<unknown> {
  let lastError: unknown
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    try {
      return await fetchOnce(url)
    } catch (error) {
      lastError = error
    }
  }
  throw lastError
}

async function cached<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key)
  if (hit && hit.expires > Date.now()) return hit.value as T
  const value = await load()
  cache.set(key, { expires: Date.now() + ttl, value })
  if (cache.size > 500) cache.delete(cache.keys().next().value as string)
  return value
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

export function getExchangeRate(): Promise<ExchangeRate> {
  return cached('exchange', RATE_TTL_MS, async () => {
    const data = (await getJson(EXCHANGE_URL)) as { compra?: { fecha?: string; valor?: unknown }; venta?: { fecha?: string; valor?: unknown } }
    if (!isNumber(data?.compra?.valor) || !isNumber(data?.venta?.valor)) throw new Error('Respuesta de tipo de cambio inesperada')
    return {
      date: String(data.venta?.fecha ?? data.compra?.fecha ?? ''),
      buy: data.compra.valor,
      sell: data.venta.valor,
      source: 'Banco Central de Costa Rica (vía API de Hacienda)',
    }
  })
}

/** Códigos WMO de Open-Meteo → texto. */
function describe(code: number): string {
  if (code === 0) return 'Despejado'
  if (code <= 3) return 'Parcialmente nublado'
  if (code <= 48) return 'Niebla'
  if (code <= 57) return 'Llovizna'
  if (code <= 67) return 'Lluvia'
  if (code <= 77) return 'Granizo o nieve'
  if (code <= 82) return 'Aguaceros'
  return 'Tormenta eléctrica'
}

type DailyForecast = {
  daily?: { time?: string[]; weather_code?: number[]; temperature_2m_max?: number[]; temperature_2m_min?: number[]; precipitation_probability_max?: Array<number | null> }
}

/** Pronóstico diario de un punto. */
async function forecastAt(latitude: number, longitude: number, days: number): Promise<WeatherReport['days']> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'America/Costa_Rica',
    forecast_days: String(days),
  })
  const forecast = (await getJson(`${FORECAST_URL}?${params}`)) as DailyForecast
  const daily = forecast?.daily
  return (daily?.time ?? []).map((date, i) => ({
    date,
    summary: describe(daily?.weather_code?.[i] ?? 0),
    tempMax: daily?.temperature_2m_max?.[i] ?? 0,
    tempMin: daily?.temperature_2m_min?.[i] ?? 0,
    rainProbability: daily?.precipitation_probability_max?.[i] ?? null,
  }))
}

/**
 * Clima por coordenadas (panel de empresas de turismo). Se redondean a 2 decimales (~1 km):
 * basta para el pronóstico, reparte la caché y no envía una ubicación exacta.
 */
export function getWeatherAt(lat: number, lon: number, days: number): Promise<WeatherReport> {
  const latitude = Math.round(lat * 100) / 100
  const longitude = Math.round(lon * 100) / 100
  return cached(`weather-at:${latitude}:${longitude}:${days}`, WEATHER_TTL_MS, async () => ({
    place: `${latitude}, ${longitude}`,
    region: null,
    days: await forecastAt(latitude, longitude, days),
  }))
}

export function getWeather(place: string, days: number): Promise<WeatherReport> {
  const key = `weather:${place.toLowerCase()}:${days}`
  return cached(key, WEATHER_TTL_MS, async () => {
    const geo = (await getJson(`${GEOCODE_URL}?${new URLSearchParams({ name: place, count: '1', language: 'es', countryCode: 'CR' })}`)) as {
      results?: Array<{ name: string; latitude: number; longitude: number; admin1?: string }>
    }
    const spot = geo?.results?.[0]
    if (!spot) return { place, region: null, days: [] }

    return { place: spot.name, region: spot.admin1 ?? null, days: await forecastAt(spot.latitude, spot.longitude, days) }
  })
}
