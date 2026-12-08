import { signal } from '@angular/core'

export function useExtraRuns() {
  const quantity = signal(1)
  return {
    quantity: quantity.asReadonly(),
    change: (value: string) => quantity.set(Math.min(10, Math.max(1, Math.trunc(Number(value) || 1)))),
  }
}
