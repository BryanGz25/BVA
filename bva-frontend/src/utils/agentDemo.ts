/** Arma la demostración de un agente con un negocio de ejemplo (funciones puras, sin red ni IA). */
import { agentDemo, blankPreview, type DemoBusiness } from '../content/es'
import { DEMO_DEFAULT_BUSINESS, DEMO_GALLERY, type DemoBusinessId } from '../config/agentDemos'
import { rubroImages } from '../config/blankPreview'
import { GALLERY_EXAMPLES, type GalleryExample } from '../config/gallery'
import { exampleSite } from './gallery'
import type { SiteModel } from './siteModel'

export type DemoScript = ReturnType<(typeof agentDemo.scripts)[keyof typeof agentDemo.scripts]>
export type DemoSite = DemoBusiness & { id: DemoBusinessId; label: string; headline: string; color: string; cover: string | null; galleryId: string }

type Template = (typeof blankPreview.templates)[number]

/** Datos de la página de ejemplo de un negocio, tomados de su plantilla. */
export function demoSite(id: DemoBusinessId): DemoSite {
  const t = blankPreview.templates.find((x: Template) => x.id === id) ?? blankPreview.templates[0]!
  return {
    id,
    label: t.label,
    name: t.name,
    headline: t.headline,
    items: t.items,
    hours: t.hours,
    address: t.address,
    color: t.color,
    cover: rubroImages(id)?.cover ?? null,
    galleryId: DEMO_GALLERY[id],
  }
}

export const hasDemo = (agentId: string): agentId is keyof typeof agentDemo.scripts => agentId in agentDemo.scripts

/** El guion del agente con los datos de ese negocio, o null si el agente no tiene demostración. */
export function demoScript(agentId: string, business: DemoBusinessId): DemoScript | null {
  return hasDemo(agentId) ? agentDemo.scripts[agentId](demoSite(business)) : null
}

/** Negocio con el que arranca un agente. */
export const defaultBusiness = (agentId: string): DemoBusinessId => DEMO_DEFAULT_BUSINESS[agentId] ?? 'salud'

/**
 * Cuántas partes de la demostración se ven en cada momento: 1 la entrada, luego un paso por
 * herramienta (cada uno «trabaja» y después muestra su resultado) y al final la entrega.
 * `stage` va de 0 a total(script); con movimiento reducido se muestra todo de una vez.
 */
export const demoTotal = (script: DemoScript) => 2 + script.steps.length

/** Dirección de muestra de la página del negocio (solo para el marco del navegador). */
export const demoAddress = (site: Pick<DemoSite, 'name'>) =>
  `${site.name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}.bva.cr`

/** Página completa de la galería que usa ese negocio (la misma que abre «Ver la página completa»). */
export function demoPage(id: DemoBusinessId): SiteModel {
  const example: GalleryExample = GALLERY_EXAMPLES.find((e) => e.id === DEMO_GALLERY[id]) ?? GALLERY_EXAMPLES[0]!
  return exampleSite(example)
}
