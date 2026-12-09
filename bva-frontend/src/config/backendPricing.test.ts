/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEFAULT_NET_PRICING, MODULAR_BASE_PRICE, MODULE_PRICES, MONTHLY_CAP, TRIAL_DAYS, withIva } from './pricing'

/**
 * El backend usa los mismos precios (sin IVA) para los datos de ejemplo: así la factura de una
 * empresa de prueba cuadra con la cotización del sitio. Sin el backend al lado, se salta.
 */
const BACKEND_PRICING = resolve(process.cwd(), '../bva-backend/src/config/pricing.ts')
const source = () => readFileSync(BACKEND_PRICING, 'utf8')
const net = (name: string) => Number(source().match(new RegExp(String.raw`${name} = ([\d_]+)`))?.[1].replace(/_/g, ''))

describe('precios del backend', () => {
  it.skipIf(!existsSync(BACKEND_PRICING))('coinciden con los del sitio', () => {
    expect(withIva(net('MODULAR_BASE_NET'))).toBe(MODULAR_BASE_PRICE)
    expect(withIva(net('MONTHLY_CAP_NET'))).toBe(MONTHLY_CAP)
    const block = source().match(/MODULE_NET_PRICES[^{]*\{([^}]*)\}/)?.[1] ?? ''
    const backend = Object.fromEntries([...block.matchAll(/(\w+): ([\d_]+)/g)].map(([, key, value]) => [key, withIva(Number(value.replace(/_/g, '')))]))
    expect(backend).toEqual(MODULE_PRICES)
    const blank = source().match(/BLANK_PLAN_NET_PRICES[^{]*\{([^}]*)\}/)?.[1] ?? ''
    expect(Object.fromEntries([...blank.matchAll(/(\w+): ([\d_]+)/g)].map(([, key, value]) => [key, Number(value.replace(/_/g, ''))]))).toEqual(DEFAULT_NET_PRICING.blankPlans)
  })
})

const BACKEND_REGISTRATION = resolve(process.cwd(), '../bva-backend/src/controllers/registrationController.ts')

describe('días de prueba del backend', () => {
  it.skipIf(!existsSync(BACKEND_REGISTRATION))('coinciden con los que promete el sitio', () => {
    const days = Number(readFileSync(BACKEND_REGISTRATION, 'utf8').match(/TRIAL_DAYS = (\d+)/)?.[1])
    expect(days).toBe(TRIAL_DAYS)
  })
})
