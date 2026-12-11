import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { RouterLink } from '@angular/router'
import { PreviewSite } from '../components/clientSite/preview-site'
import { PageLoader } from '../components/ui/page-loader'
import { SeasonalDecor } from '../components/decor/seasonal-decor'
import { usePageMeta } from '../hooks/usePageMeta'
import { useParams } from '../hooks/useRouter'
import { useTenantSite } from '../hooks/useTenantSite'
import { fontFamily, previewTheme } from '../utils/blankPreview'
import { siteFromPublic } from '../utils/siteModel'
import { resolveDecor } from '../utils/seasons'
import { PATHS } from '../routing/paths'
import { tenantSite as text } from '../content/es'

/**
 * /sitio/:slug — la página pública real de una empresa cliente, con sus datos de la API y sin el
 * encabezado de BVA. Su formulario de contacto envía de verdad: la solicitud llega a su panel.
 */
@Component({
  selector: 'bva-tenant-site-page',
  imports: [RouterLink, PreviewSite, PageLoader, SeasonalDecor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (tenant.status() === 'loading') {
      <bva-page-loader [page]="true" />
    } @else if (tenant.status() !== 'ok' || !tenant.data()) {
      <main class="grid min-h-svh place-items-center bg-mist p-6 text-center">
        <div class="flex max-w-105 flex-col gap-3">
          <h1 class="text-2xl">{{ tenant.status() === 'notFound' ? text.notFound : text.error }}</h1>
          <p class="text-muted">{{ text.help }}</p>
          <a [routerLink]="home" class="font-semibold text-blue-strong">{{ text.back }}</a>
        </div>
      </main>
    } @else if (view(); as v) {
      <main
        class="min-h-svh bg-white"
        [style.--pv-accent]="v.vars.accent"
        [style.--pv-on-accent]="v.vars.onAccent"
        [style.--pv-font]="v.vars.font"
      >
        <h1 class="sr-only">{{ v.name }}</h1>
        <bva-seasonal-decor [season]="v.season" placement="strip" />
        <bva-preview-site [site]="v.site" [logoUrl]="v.logoUrl" [coverUrl]="null" [zone]="null" stepLabel="" [sendLead]="tenant.send" />
      </main>
    }
  `,
})
export class TenantSitePage {
  private readonly params = useParams()
  protected readonly tenant = useTenantSite(() => (this.params()['slug'] as string | undefined) ?? '')
  protected readonly text = text
  protected readonly home = PATHS.home
  protected readonly view = computed(() => {
    const data = this.tenant.data()
    if (!data) return null
    const site = siteFromPublic(data)
    const theme = previewTheme(site.draft.color)
    return {
      site,
      name: data.name,
      logoUrl: data.logoUrl,
      season: resolveDecor(data.decor),
      vars: { accent: theme.accent, onAccent: theme.onAccent, font: fontFamily(site.draft.font) },
    }
  })
  constructor() {
    usePageMeta(() => {
      const name = this.tenant.data()?.name
      return { title: name ?? text.loadingTitle, description: name ? text.description(name) : text.loadingTitle }
    })
  }
}
