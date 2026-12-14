import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core'
import { DemoBlockView } from './demo-block'
import { TONE_CLASSES, type DemoBlock, type DemoRunView } from '../../utils/agentLiveDemo'
import { agentLiveDemo as text } from '../../content/es'

/** El resultado de la ejecución: estado, de dónde viene (IA en vivo o ejemplo), el contenido por bloques y los datos técnicos. */
@Component({
  selector: 'bva-demo-result',
  imports: [DemoBlockView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <section class="grid animate-rise gap-4 rounded-lg border border-line bg-white p-5 shadow-[0_24px_60px_-40px_rgba(47,91,255,0.55)]" aria-labelledby="demo-result-title">
      <header class="flex flex-wrap items-center gap-2">
        <h3 id="demo-result-title" class="mr-1 text-[1.15rem]">{{ text.result.title }}</h3>
        <span [class]="'rounded-full px-2.5 py-1 text-[0.75rem] font-bold ' + (run().result === 'ok' ? tone.good.chip : tone.warn.chip)">
          {{ run().result === 'ok' ? text.result.okBadge : text.result.reviewBadge }}
        </span>
        <span [class]="'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.75rem] font-bold ' + (live() ? tone.info.chip : tone.neutral.chip)">
          @if (live()) {
            <span aria-hidden="true" class="size-2 animate-pulse rounded-full bg-blue"></span>
          }
          {{ live() ? text.result.liveBadge : text.result.sampleBadge }}
        </span>
        @if (meta()) {
          <span class="text-[0.75rem] text-muted">{{ meta() }}</span>
        }
      </header>
      @if (run().result === 'revisar') {
        <p [class]="'m-0 rounded-md border px-3 py-2 text-[0.85rem] ' + tone.warn.box">
          {{ text.result.reviewNote }}
          @if (run().reviewReason) {
            <strong class="block">{{ run().reviewReason }}</strong>
          }
        </p>
      }
      @for (block of blocks(); track $index) {
        <bva-demo-block [block]="block" class="animate-rise" [style.animation-delay.ms]="$index * 90" />
      } @empty {
        <p class="m-0 text-sm text-muted">{{ text.result.unreadable }}</p>
      }
      <button type="button" (click)="technical.set(!technical())" [attr.aria-expanded]="technical()" class="cursor-pointer justify-self-start text-xs text-muted hover:underline">
        {{ technical() ? text.result.hideTechnical : text.result.technical }}
      </button>
      @if (technical() || !blocks().length) {
        <pre class="m-0 max-h-72 overflow-auto rounded-md bg-mist p-3 text-xs wrap-break-word whitespace-pre-wrap">{{ json() }}</pre>
      }
    </section>
  `,
})
export class DemoResult {
  readonly run = input.required<DemoRunView>()
  readonly blocks = input.required<readonly DemoBlock[]>()
  protected readonly text = text
  protected readonly tone = TONE_CLASSES
  protected readonly technical = signal(false)
  protected readonly live = computed(() => this.run().source === 'vivo')
  protected readonly json = computed(() => JSON.stringify(this.run().output, null, 2))
  protected readonly meta = computed(() => {
    const { durationMs, tokens } = this.run()
    return durationMs === null ? '' : [text.result.seconds(durationMs), tokens === null ? '' : text.result.tokens(tokens)].filter(Boolean).join(' · ')
  })
}
