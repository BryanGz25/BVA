import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { Button } from '../ui/button'
import { useOnboarding } from '../../hooks/useOnboarding'
import { panel } from '../../content/es'
import { tenantSiteUrl } from '../../routing/paths'
import type { OnboardingStep } from '../../utils/onboarding'
import type { PanelTab } from '../../utils/tenantPanel'

/** «Primeros pasos»: lista corta para que un cliente nuevo deje su cuenta lista. */
@Component({
  selector: 'bva-panel-onboarding',
  imports: [AdminCard, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (guide.visible()) {
      <bva-admin-card [title]="text.title" [lead]="text.lead">
        <bva-button card-actions variant="ghost" (click)="guide.dismiss()">{{ text.hide }}</bva-button>
        <div class="grid gap-4">
          <div class="flex items-center gap-3">
            <progress class="h-2 w-full accent-blue" [max]="guide.steps().length" [value]="guide.done()" [attr.aria-label]="text.title"></progress>
            <span class="shrink-0 text-sm font-semibold text-dim tabular-nums">{{ text.progress(guide.done(), guide.steps().length) }}</span>
          </div>
          <ol class="m-0 grid list-none gap-2 p-0">
            @for (step of guide.steps(); track step.key) {
              <li class="flex flex-wrap items-center gap-3 rounded-md bg-subtle p-3">
                <span aria-hidden="true" class="grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold" [class]="step.done ? 'bg-blue text-white' : 'border border-edge text-dim'">{{ step.done ? '✓' : $index + 1 }}</span>
                <div class="min-w-0 flex-1">
                  <p class="font-semibold" [class.text-dim]="step.done">{{ copy(step).title }}</p>
                  <p class="text-sm text-dim">{{ copy(step).hint }}</p>
                </div>
                @if (step.done) {
                  <span class="text-sm font-semibold text-blue-strong dark:text-blue-soft">{{ text.doneLabel }}</span>
                } @else if (step.tab; as t) {
                  <bva-button variant="secondary" (click)="go(step, t)">{{ text.open }}</bva-button>
                } @else {
                  <bva-button variant="secondary" [href]="siteUrl(slug())" (click)="guide.mark(step.key)">{{ text.open }} ↗</bva-button>
                }
              </li>
            }
          </ol>
        </div>
      </bva-admin-card>
    }
  `,
})
export class PanelOnboarding {
  readonly slug = input.required<string>()
  readonly logoUrl = input<string | null>(null)
  readonly modules = input.required<readonly string[]>()
  readonly tabs = input.required<readonly PanelTab[]>()
  readonly tab = output<PanelTab>()
  protected readonly text = panel.home.onboarding
  protected readonly siteUrl = tenantSiteUrl
  protected readonly guide = useOnboarding({
    slug: () => this.slug(),
    logoUrl: () => this.logoUrl(),
    modules: () => this.modules(),
    tabs: () => this.tabs(),
  })
  protected readonly copy = (step: OnboardingStep) => this.text.steps[step.key]
  protected go(step: OnboardingStep, tab: PanelTab) {
    this.guide.mark(step.key)
    this.tab.emit(tab)
  }
}
