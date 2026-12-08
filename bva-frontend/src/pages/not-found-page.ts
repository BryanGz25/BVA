import { ChangeDetectionStrategy, Component } from '@angular/core'
import { Logo } from '../components/brand/logo'
import { Button } from '../components/ui/button'
import { usePageMeta } from '../hooks/usePageMeta'
import { PATHS } from '../routing/paths'
import { pages } from '../content/es'

@Component({
  selector: 'bva-not-found-page',
  imports: [Logo, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section
      class="flex min-h-svh items-center bg-[rgba(10,10,11,0.5)] pt-[calc(var(--spacing-header)+4rem)] pb-24 text-white"
      aria-labelledby="notfound-title"
    >
      <div class="page-container flex animate-[rise_600ms_var(--ease-brand)_both] flex-col items-center gap-4 text-center">
        <bva-logo [size]="96" tone="light" />
        <p class="font-display text-[clamp(3rem,10vw,6rem)] leading-none font-extrabold tracking-tighter text-blue" aria-hidden="true">404</p>
        <h1 id="notfound-title" class="text-title-lg">{{ text.heading }}</h1>
        <p class="max-w-136 text-[1.0625rem] text-muted-on-dark">{{ text.text }}</p>
        <div class="mt-4 flex flex-wrap justify-center gap-3">
          <bva-button [to]="paths.home">{{ text.home }}</bva-button>
          <bva-button [to]="paths.contact" variant="secondary" [onDark]="true">{{ text.contact }}</bva-button>
        </div>
      </div>
    </section>
  `,
})
export class NotFoundPage {
  protected readonly text = pages.notFound
  protected readonly paths = PATHS
  constructor() {
    usePageMeta({ title: pages.notFound.title, noindex: true })
  }
}
