import { signal } from '@angular/core'
import { MAX_DEMO_USES } from '../utils/modularPlan'

/**
 * Pruebas de los módulos dentro del panel de ejemplo: cuántas veces se usó cada uno.
 * Cada uso agrega un movimiento y mueve su cifra; tiene un máximo para que la lista no crezca.
 */
export function useModuleDemo() {
  const uses = signal<Record<string, number>>({})
  const tryModule = (id: string) => uses.update((current) => ({ ...current, [id]: Math.min((current[id] ?? 0) + 1, MAX_DEMO_USES) }))
  return { uses: uses.asReadonly(), tryModule }
}
