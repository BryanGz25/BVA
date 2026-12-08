import { ChangeDetectionStrategy, Component } from '@angular/core'
import { SectionHeading } from '../ui/section-heading'
import { ChooserResult } from './chooser-result'
import { ChooserMiniBar } from './chooser-mini-bar'
import { useChooser } from '../../hooks/useChooser'
import { chooser, modularPlan } from '../../content/es'

const OPTION =
  'flex cursor-pointer flex-col gap-0.5 rounded-md border px-4 py-3 text-left transition-[border-color,background-color,transform] duration-160 ease-brand active:scale-[0.98]'
const ON = 'border-blue bg-[rgba(47,91,255,0.16)] text-white'
const OFF = 'border-line-dark bg-transparent text-muted-on-dark hover:border-muted-on-dark hover:text-white'

/**
 * "Le ayudamos a elegir": la persona marca en palabras simples qué quiere que haga su página y su
 * tipo de negocio; al lado ve al instante si le conviene la página blanca o la modular, por qué y
 * cuánto costaría. Un botón abre el asistente con todo ya elegido.
 */
@Component({
  selector: 'bva-page-chooser',
  imports: [SectionHeading, ChooserResult, ChooserMiniBar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section id="elegir" class="scroll-mt-header bg-ink py-24 text-white max-[860px]:py-16" aria-labelledby="elegir-title">
      <div class="page-container flex flex-col gap-10">
        <bva-section-heading id="elegir-title" [eyebrow]="text.eyebrow" [title]="text.title" [lead]="text.lead" [onDark]="true" />
        <div class="grid grid-cols-[minmax(0,1fr)_minmax(320px,420px)] items-start gap-8 max-[960px]:grid-cols-1">
          <div class="flex flex-col gap-8">
            <fieldset class="m-0 flex flex-col gap-3 border-0 p-0">
              <legend class="mb-1 font-display text-[1.15rem] font-bold">{{ text.needsTitle }}</legend>
              <p class="-mt-1 text-[0.85rem] text-muted-on-dark">{{ text.needsHelp }}</p>
              <div class="grid grid-cols-3 gap-2.5 max-[1100px]:grid-cols-2 max-[520px]:grid-cols-1">
                @for (need of text.needs; track need.id) {
                  @let checked = state.needs().includes(need.id);
                  <button type="button" role="checkbox" [attr.aria-checked]="checked" (click)="state.toggleNeed(need.id)" [class]="option + ' ' + (checked ? on : off)">
                    <span class="flex items-center gap-2 font-semibold">
                      <span
                        aria-hidden="true"
                        [class]="'grid size-5 shrink-0 place-items-center rounded-sm border text-[0.7rem] ' + (checked ? 'border-blue bg-blue text-white' : 'border-muted-on-dark')"
                      >{{ checked ? '✓' : '' }}</span>
                      {{ need.label }}
                    </span>
                    <span class="pl-7 text-[0.78rem] text-muted-on-dark">{{ need.hint }}</span>
                  </button>
                }
              </div>
            </fieldset>

            <fieldset class="m-0 flex flex-col gap-3 border-0 p-0">
              <legend class="mb-1 font-display text-[1.15rem] font-bold">{{ text.businessTitle }}</legend>
              <div role="radiogroup" [attr.aria-label]="text.businessTitle" class="flex flex-wrap gap-2">
                @for (b of businesses; track b.id) {
                  <button
                    type="button"
                    role="radio"
                    [attr.aria-checked]="state.business() === b.id"
                    (click)="state.setBusiness(b.id)"
                    [class]="'min-h-10 cursor-pointer rounded-full border px-4 text-[0.85rem] font-semibold transition-colors duration-160 ' + (state.business() === b.id ? on : off)"
                  >{{ b.label }}</button>
                }
              </div>
            </fieldset>
          </div>

          <div id="elegir-resultado" class="sticky top-[calc(var(--spacing-header)+1rem)] scroll-mt-[calc(var(--spacing-header)+1rem)] max-[960px]:static">
            <bva-chooser-result [recommendation]="state.recommendation()" [alternative]="state.alternative()" (open)="state.open($event)" />
          </div>
        </div>
        <bva-chooser-mini-bar [recommendation]="state.recommendation()" targetId="elegir-resultado" />
      </div>
    </section>
  `,
})
export class PageChooser {
  protected readonly state = useChooser()
  protected readonly text = chooser
  protected readonly businesses = modularPlan.businesses
  protected readonly option = OPTION
  protected readonly on = ON
  protected readonly off = OFF
}
