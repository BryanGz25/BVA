import type { CSSProperties } from 'react'
import { Link, useParams } from 'react-router-dom'
import PreviewSite from '../components/clientSite/PreviewSite'
import PageLoader from '../components/ui/PageLoader'
import SeasonalDecor from '../components/ui/SeasonalDecor'
import { resolveDecor } from '../utils/seasons'
import { usePageMeta } from '../hooks/usePageMeta'
import { useTenantSite } from '../hooks/useTenantSite'
import { fontFamily, previewTheme } from '../utils/blankPreview'
import { siteFromPublic } from '../utils/siteModel'
import { PATHS } from '../routing/paths'
import { tenantSite as text } from '../content/es'

/**
 * /sitio/:slug — la página pública real de una empresa cliente, con sus datos de la API y sin el
 * encabezado de BVA. Su formulario de contacto envía de verdad: la solicitud llega a su panel.
 */
export default function TenantSitePage() {
  const { slug = '' } = useParams()
  const { status, data, send } = useTenantSite(slug)
  usePageMeta({ title: data?.name ?? text.loadingTitle, description: data ? text.description(data.name) : text.loadingTitle })

  if (status === 'loading') return <PageLoader page />
  if (status !== 'ok' || !data) {
    return (
      <main className="grid min-h-svh place-items-center bg-mist p-6 text-center">
        <div className="flex max-w-105 flex-col gap-3">
          <h1 className="text-2xl">{status === 'notFound' ? text.notFound : text.error}</h1>
          <p className="text-muted">{text.help}</p>
          <Link to={PATHS.home} className="font-semibold text-blue-strong">{text.back}</Link>
        </div>
      </main>
    )
  }

  const site = siteFromPublic(data)
  const theme = previewTheme(site.draft.color)
  const vars = { '--pv-accent': theme.accent, '--pv-on-accent': theme.onAccent, '--pv-font': fontFamily(site.draft.font) } as CSSProperties
  return (
    <main style={vars} className="min-h-svh bg-white">
      <h1 className="sr-only">{data.name}</h1>
      <SeasonalDecor season={resolveDecor(data.decor)} placement="strip" />
      <PreviewSite site={site} logoUrl={data.logoUrl} coverUrl={null} zone={null} stepLabel="" sendLead={send} />
    </main>
  )
}
