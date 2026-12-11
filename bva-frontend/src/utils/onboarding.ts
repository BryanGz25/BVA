/**
 * «Primeros pasos» del panel de empresas: qué le falta configurar a un cliente nuevo.
 * Lo que se puede saber por los datos (logo, módulos) se marca solo; lo demás, al abrirlo.
 */
import type { PanelTab } from './tenantPanel'

export type OnboardingKey = 'marca' | 'modulos' | 'equipo' | 'perfil' | 'sitio'

export type OnboardingStep = { key: OnboardingKey; done: boolean; tab: PanelTab | null }

type Input = {
  logoUrl: string | null
  modules: readonly string[]
  tabs: readonly PanelTab[]
  /** Pasos que la persona ya abrió (guardados en el navegador). */
  visited: ReadonlySet<string>
}

/** Pasos que aplican a este rol, en orden. Un paso sin pestaña (la página pública) es un enlace. */
export function onboardingSteps({ logoUrl, modules, tabs, visited }: Input): OnboardingStep[] {
  const all: OnboardingStep[] = [
    { key: 'marca', tab: 'marca', done: Boolean(logoUrl) || visited.has('marca') },
    { key: 'modulos', tab: 'modulos', done: modules.length > 0 || visited.has('modulos') },
    { key: 'equipo', tab: 'equipo', done: visited.has('equipo') },
    { key: 'perfil', tab: 'perfil', done: visited.has('perfil') },
    { key: 'sitio', tab: null, done: visited.has('sitio') },
  ]
  return all.filter((step) => step.tab === null || tabs.includes(step.tab))
}

/** Lista guardada («marca,equipo») a conjunto, ignorando claves desconocidas. */
export function parseVisited(raw: string | null): Set<string> {
  const known = new Set<string>(['marca', 'modulos', 'equipo', 'perfil', 'sitio'])
  return new Set((raw ?? '').split(',').filter((k) => known.has(k)))
}
