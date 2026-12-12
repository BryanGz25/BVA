import { computed, effect, linkedSignal, signal, untracked } from '@angular/core'
import { DEMO_TIMING, type DemoBusinessId } from '../config/agentDemos'
import { useReducedMotion } from '../context/motion'
import { IS_BROWSER } from '../utils/browser'
import { useSessionHint } from './useSessionHint'
import { defaultBusiness, demoPage, demoScript, demoSite, demoTotal } from '../utils/agentDemo'

/**
 * Vista previa de un agente: el negocio de ejemplo (cambia al del agente cuando se elige otro) y la
 * reproducción paso a paso. `stage` cuenta lo que ya se ve (ver demoTotal). En el servidor y con
 * «reducir movimiento» se muestra todo de una vez. No llama a la API ni a la IA.
 */
export function useAgentDemo(agent: () => string) {
  const reduced = useReducedMotion()
  const session = useSessionHint()
  const business = linkedSignal<string, DemoBusinessId>({ source: agent, computation: (id) => defaultBusiness(id) })
  const site = computed(() => demoSite(business()))
  const page = computed(() => demoPage(business()))
  const script = computed(() => demoScript(agent(), business()))
  const total = computed(() => {
    const s = script()
    return s ? demoTotal(s) : 0
  })
  const stage = signal(0)
  const run = signal(0)

  effect((onCleanup) => {
    run()
    const end = total()
    if (!IS_BROWSER || untracked(reduced)) {
      stage.set(end)
      return
    }
    stage.set(0)
    let timer: ReturnType<typeof setTimeout> | undefined
    const next = () => {
      const now = untracked(stage)
      if (now >= end) return
      timer = setTimeout(
        () => {
          stage.set(now + 1)
          next()
        },
        now === 0 ? DEMO_TIMING.inputMs : now === end - 1 ? DEMO_TIMING.stepMs + DEMO_TIMING.outputMs : DEMO_TIMING.stepMs,
      )
    }
    next()
    onCleanup(() => clearTimeout(timer))
  })

  /** Estado de la herramienta i: aún no empieza, trabajando o lista. */
  const stepState = (i: number): 'pending' | 'working' | 'done' => {
    const s = stage()
    if (s >= 2 + i) return 'done'
    return s === 1 + i ? 'working' : 'pending'
  }

  return {
    business,
    site,
    page,
    script,
    stage: stage.asReadonly(),
    showInput: computed(() => stage() >= 1),
    showOutput: computed(() => total() > 0 && stage() >= total()),
    stepState,
    replay: () => run.update((n) => n + 1),
    /** Con sesión del panel se prueba allí; si no, se pide crear una cuenta. */
    hasAccount: computed(() => session() === 'panel'),
  }
}

export type AgentDemoApi = ReturnType<typeof useAgentDemo>
