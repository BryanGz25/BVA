import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core'
import { CopyButton } from './copy-button'
import { describeOutput } from '../../utils/agentOutput'
import { panel } from '../../content/es'

/**
 * Resultado de un agente en forma legible: textos, cifras, listas y tarjetas, con botón para copiar
 * los mensajes. El JSON queda como «datos técnicos» para quien integra o revisa.
 */
@Component({
  selector: 'bva-agent-output',
  imports: [CopyButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-3 text-sm' },
  template: `
    @if (reviewReason()) {
      <p class="rounded-md bg-[rgba(245,158,11,0.12)] px-3 py-2 text-[#92400e]"><strong>{{ text.reviewNote }}</strong> {{ reviewReason() }}</p>
    }
    @for (section of sections(); track $index) {
      <section class="grid gap-1.5">
        @if (section.label) {
          <h4 class="m-0 text-xs font-semibold tracking-wide text-dim uppercase">{{ section.label }}</h4>
        }
        @switch (section.kind) {
          @case ('text') {
            <p class="m-0 whitespace-pre-wrap">{{ section.text }}</p>
            @if (section.copy) {
              <bva-copy-button [value]="section.text" />
            }
          }
          @case ('value') {
            <p class="m-0 font-semibold">{{ section.text }}</p>
          }
          @case ('list') {
            <ul class="m-0 grid list-disc gap-1 pl-5">
              @for (item of section.items; track $index) {
                <li>{{ item }}</li>
              }
            </ul>
          }
          @case ('cards') {
            <div class="grid gap-2 md:grid-cols-2">
              @for (card of section.cards; track $index) {
                <div class="grid gap-1 rounded-md border border-edge p-3">
                  @if (card.title) {
                    <span class="font-semibold">{{ card.title }}</span>
                  }
                  @for (field of card.fields; track $index) {
                    <span class="block wrap-break-word whitespace-pre-wrap">
                      @if (field.label) {
                        <span class="text-dim">{{ field.label }}:</span>
                      }
                      {{ field.text }}
                    </span>
                    @if (field.copy) {
                      <bva-copy-button [value]="field.text" />
                    }
                  }
                </div>
              }
            </div>
          }
        }
      </section>
    }
    <button type="button" (click)="technical.set(!technical())" [attr.aria-expanded]="technical()" class="cursor-pointer justify-self-start text-xs text-dim hover:underline">
      {{ technical() ? text.hideTechnical : text.technical }}
    </button>
    @if (technical()) {
      <pre class="m-0 max-h-72 overflow-auto rounded-md bg-subtle p-3 text-xs wrap-break-word whitespace-pre-wrap">{{ json() }}</pre>
    }
  `,
})
export class AgentOutput {
  readonly output = input<unknown>(null)
  readonly reviewReason = input<string | null>(null)
  protected readonly text = panel.agents
  protected readonly technical = signal(false)
  protected readonly sections = computed(() => describeOutput(this.output(), { ...this.text.output }))
  protected readonly json = computed(() => JSON.stringify(this.output(), null, 2))
}
