import { DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core'
import { DEMO_AGENTS, findDemoAgent, type DemoAgentId, type DemoScenarioId } from '../config/agentDemo'
import { DEMO_SAMPLES } from '../content/agentDemoSamples'
import { agentLiveDemo as text } from '../content/es'
import { fetchDemoStatus, runLiveDemo, type LiveRun } from '../services/agentDemoService'
import { IS_BROWSER } from '../utils/browser'
import { describeDemo, noticeFor, stepLabels, type DemoRunView, type NoticeKey } from '../utils/agentLiveDemo'

export type DemoMode = 'vivo' | 'ejemplo'
export type DemoPhase = 'idle' | 'working' | 'done'
export type DemoStep = { label: string; state: 'pending' | 'active' | 'done' }

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
/** Pausa entre un paso y el siguiente: con la IA en vivo ya pasó el tiempo de verdad, así que se repasa rápido. */
const PACE = { vivo: 380, ejemplo: 650 }

const fromSample = (id: DemoScenarioId): DemoRunView => ({ source: 'ejemplo', ...DEMO_SAMPLES[id], durationMs: null, tokens: null })

function fromLive(run: LiveRun): DemoRunView {
  if (!run.output || typeof run.output !== 'object') throw new Error('Resultado vacío')
  return { source: 'vivo', result: run.result, output: run.output, reviewReason: run.reviewReason, tools: run.tools.map((tool) => tool.name), durationMs: run.durationMs, tokens: run.tokens }
}

/**
 * Estado de la demostración: qué agente y caso se eligió, cómo se ejecuta (IA en vivo o datos de
 * prueba), los pasos que se animan mientras trabaja y el resultado. Si la IA en vivo falla, muestra
 * el resultado de ejemplo y avisa por qué.
 */
export function useAgentLiveDemo() {
  const agentId = signal<DemoAgentId>(DEMO_AGENTS[0].id)
  const scenarioId = signal<DemoScenarioId>(DEMO_AGENTS[0].scenarios[0])
  const mode = signal<DemoMode>('ejemplo')
  const liveAvailable = signal<boolean | null>(null)
  const phase = signal<DemoPhase>('idle')
  const steps = signal<DemoStep[]>([])
  const result = signal<DemoRunView | null>(null)
  const notice = signal<NoticeKey | null>(null)
  let current = 0
  let modeChosen = false
  inject(DestroyRef).onDestroy(() => {
    current += 1
  })

  const agent = computed(() => findDemoAgent(agentId())!)
  const scenario = computed(() => ({ id: scenarioId(), ...text.scenarios[scenarioId()] }))
  const blocks = computed(() => {
    const run = result()
    return run ? describeDemo(agentId(), run.output, { request: scenario().request }) : []
  })

  const reset = () => {
    current += 1
    phase.set('idle')
    steps.set([])
    result.set(null)
    notice.set(null)
  }
  const pickAgent = (id: DemoAgentId) => {
    agentId.set(id)
    scenarioId.set(findDemoAgent(id)!.scenarios[0])
    reset()
  }
  const pickScenario = (id: DemoScenarioId) => {
    scenarioId.set(id)
    reset()
  }
  const setMode = (next: DemoMode) => {
    if (next === 'vivo' && liveAvailable() === false) return
    modeChosen = true
    mode.set(next)
    reset()
  }

  const mark = (index: number, state: DemoStep['state']) => steps.update((list) => list.map((step, i) => (i === index ? { ...step, state } : step)))

  /** Anima los pasos uno por uno; corta si se pidió otra cosa mientras tanto. */
  async function play(labels: string[], pace: number, run: number) {
    steps.set(labels.map((label, i) => ({ label, state: i === 0 ? 'done' : 'pending' })))
    for (let i = 1; i < labels.length; i += 1) {
      mark(i, 'active')
      await sleep(pace)
      if (run !== current) return
      mark(i, 'done')
    }
  }

  async function start() {
    const run = ++current
    const id = scenarioId()
    result.set(null)
    notice.set(null)
    phase.set('working')
    let view: DemoRunView
    if (mode() === 'vivo') {
      steps.set([{ label: text.steps.read, state: 'done' }, { label: text.steps.thinking, state: 'active' }])
      try {
        view = fromLive(await runLiveDemo(id))
      } catch (error) {
        notice.set(noticeFor(error))
        view = fromSample(id)
      }
    } else {
      steps.set([{ label: text.steps.read, state: 'active' }])
      await sleep(500)
      view = fromSample(id)
    }
    if (run !== current) return
    await play(stepLabels(view.tools), PACE[view.source === 'vivo' ? 'vivo' : 'ejemplo'], run)
    if (run !== current) return
    result.set(view)
    phase.set('done')
  }

  // Solo en el navegador (al prerenderizar no se pide nada a la API): ¿hay IA en vivo ahora?
  afterNextRender(() => {
    if (!IS_BROWSER || navigator.userAgent.includes('jsdom')) return
    fetchDemoStatus()
      .then((status) => status.live)
      .catch(() => false)
      .then((live) => {
        liveAvailable.set(live)
        if (!modeChosen) mode.set(live ? 'vivo' : 'ejemplo')
      })
  })

  return {
    agents: DEMO_AGENTS,
    agentId: agentId.asReadonly(),
    agent,
    scenario,
    mode: mode.asReadonly(),
    liveAvailable: liveAvailable.asReadonly(),
    phase: phase.asReadonly(),
    steps: steps.asReadonly(),
    result: result.asReadonly(),
    notice: notice.asReadonly(),
    blocks,
    pickAgent,
    pickScenario,
    setMode,
    start,
  }
}

export type AgentLiveDemoApi = ReturnType<typeof useAgentLiveDemo>
