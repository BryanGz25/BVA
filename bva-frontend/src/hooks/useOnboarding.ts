import { computed, signal } from '@angular/core'
import { readStorage, writeStorage } from '../utils/storage'
import { onboardingSteps, parseVisited, type OnboardingKey } from '../utils/onboarding'
import type { PanelTab } from '../utils/tenantPanel'

type Source = { slug: () => string; logoUrl: () => string | null; modules: () => readonly string[]; tabs: () => readonly PanelTab[] }

/**
 * Lista de «Primeros pasos» del panel. Recuerda en este navegador qué pasos abrió la persona
 * y si cerró la lista. Las entradas llegan como funciones: no se leen al construir.
 */
export function useOnboarding(source: Source) {
  const key = (suffix: string) => `bva:primeros-pasos:${source.slug()}:${suffix}`
  // Se leen al primer uso (no al construir), cuando ya existe la empresa.
  const visited = signal<Set<string> | null>(null)
  const dismissed = signal<boolean | null>(null)
  const seen = () => visited() ?? parseVisited(readStorage(key('hechos')))

  const steps = computed(() =>
    onboardingSteps({ logoUrl: source.logoUrl(), modules: source.modules(), tabs: source.tabs(), visited: seen() }),
  )
  const done = computed(() => steps().filter((s) => s.done).length)
  const visible = computed(() => {
    const closed = dismissed() ?? readStorage(key('cerrado')) === '1'
    return !closed && steps().length > 0 && done() < steps().length
  })

  const mark = (step: OnboardingKey) => {
    const next = new Set(seen()).add(step)
    visited.set(next)
    writeStorage(key('hechos'), [...next].join(','))
  }
  const dismiss = () => {
    dismissed.set(true)
    writeStorage(key('cerrado'), '1')
  }

  return { steps, done, visible, mark, dismiss }
}
