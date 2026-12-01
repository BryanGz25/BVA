import { blankPreview, clientSite, gallery, modularPlan, pricing } from '../content/es'
import type { GalleryExample } from '../config/gallery'

/** Textos visibles de un ejemplo: nombre del negocio, rubro, diseño y qué incluye. */
export function exampleText(e: GalleryExample) {
  const template = blankPreview.templates.find((t) => t.id === e.template)
  const layout = clientSite.layouts.find((l) => l.id === e.layout)?.label ?? e.layout
  const detail =
    e.kind === 'modular'
      ? gallery.modules((e.modules ?? []).map((m) => modularPlan.modules.find((x) => x.id === m)?.name ?? m).join(', '))
      : gallery.plan(pricing.blankPlans.find((p) => p.id === e.plan)?.name ?? e.plan ?? '')
  return {
    name: template?.name ?? e.template,
    business: template?.label ?? e.template,
    kind: gallery.kinds[e.kind],
    layout: gallery.layout(layout),
    detail,
  }
}
