import { afterEach, describe, expect, it, vi } from 'vitest'
import * as pricing from '../config/pricing'
import { loadLivePricing } from './pricingService'
import { modularQuote } from '../utils/pricing'

const { DEFAULT_NET_PRICING, applyPricing, withIva } = pricing
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

afterEach(() => {
  applyPricing(DEFAULT_NET_PRICING)
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('precios configurables desde el panel', () => {
  it('applyPricing cambia lo que calcula el sitio y avisa solo si algo cambió', () => {
    const listener = vi.fn()
    const stop = pricing.onPricingChange(listener)
    expect(applyPricing(DEFAULT_NET_PRICING)).toBe(false)
    expect(applyPricing({ ...DEFAULT_NET_PRICING, modularBase: 60_000, modules: { crm: 30_000 } })).toBe(true)
    expect(pricing.MODULAR_BASE_PRICE).toBe(withIva(60_000))
    expect(pricing.MODULE_PRICES.crm).toBe(withIva(30_000))
    // Lo que no vino queda con su valor por defecto.
    expect(pricing.MODULE_PRICES.tourism).toBe(withIva(DEFAULT_NET_PRICING.modules.tourism))
    expect(modularQuote([], 'mensual').monthly).toBe(withIva(60_000))
    expect(listener).toHaveBeenCalledTimes(1)
    stop()
  })

  it('usa los precios del servidor, los guarda y no rompe el sitio si la API falla', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({ pricing: { ...DEFAULT_NET_PRICING, monthlyCap: 200_000 } })))
    await loadLivePricing()
    expect(pricing.MONTHLY_CAP).toBe(withIva(200_000))
    expect(JSON.parse(localStorage.getItem('bva:precios')!).monthlyCap).toBe(200_000)

    applyPricing(DEFAULT_NET_PRICING)
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('sin red') }))
    await loadLivePricing()
    // Sin API, se usan los últimos precios conocidos del navegador.
    expect(pricing.MONTHLY_CAP).toBe(withIva(200_000))

    localStorage.setItem('bva:precios', JSON.stringify({ modularBase: 'gratis' }))
    applyPricing(DEFAULT_NET_PRICING)
    vi.stubGlobal('fetch', vi.fn(async () => json({ pricing: { modularBase: -1 } })))
    await loadLivePricing()
    expect(pricing.MODULAR_BASE_PRICE).toBe(withIva(DEFAULT_NET_PRICING.modularBase))
  })
})
