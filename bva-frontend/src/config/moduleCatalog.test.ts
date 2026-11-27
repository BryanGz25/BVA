/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MODULE_PRICES } from './pricing'
import { MODULE_KEYS as ADMIN_MODULE_KEYS } from './adminDemo'
import { modularPlan } from '../content/es'

/**
 * Catálogo real de módulos del backend: lo que el super administrador puede activar a una empresa.
 * Si el frontend se prueba sin el backend al lado, esta comprobación se salta.
 */
const BACKEND_CATALOG = resolve(process.cwd(), '../bva-backend/src/config/modules.ts')

const backendKeys = (): string[] =>
  [...readFileSync(BACKEND_CATALOG, 'utf8').matchAll(/key:\s*'([a-z_]+)'/g)].map((m) => m[1]).sort()

describe('catálogo de módulos', () => {
  it.skipIf(!existsSync(BACKEND_CATALOG))(
    'el plan modular vende exactamente los módulos del backend',
    () => {
      const keys = backendKeys()
      expect(keys.length).toBeGreaterThan(0)
      expect(modularPlan.modules.map((m) => m.id).sort()).toEqual(keys)
      expect(Object.keys(MODULE_PRICES).sort()).toEqual(keys)
    },
  )

  it('el panel de administración usa las mismas claves que el plan modular', () => {
    expect([...ADMIN_MODULE_KEYS].sort()).toEqual(modularPlan.modules.map((m) => m.id).sort())
  })
})
