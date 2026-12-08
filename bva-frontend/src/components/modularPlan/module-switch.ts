import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { modularPlan, pricing, wizard, type PlanModule } from '../../content/es'
import { formatColones, modulePrice } from '../../utils/pricing'

const { toggle } = modularPlan

/** Fila de un módulo con su precio mensual y un interruptor (role="switch") para activarlo. */
@Component({
  selector: 'bva-module-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <div [class]="'flex items-start gap-4 rounded-md border p-4 transition-[border-color,background-color,box-shadow] duration-160 ease-brand ' + (on() ? 'border-blue bg-[rgba(47,91,255,0.04)] shadow-[0_0_0_3px_rgba(47,91,255,0.12)]' : 'border-line bg-white hover:border-muted-on-dark')">
      <div class="flex min-w-0 flex-1 flex-col gap-1">
        <div class="flex flex-wrap items-center gap-2">
          <label [attr.for]="id()" class="cursor-pointer font-semibold text-ink">{{ module().name }}</label>
          @if (suggested()) {
            <span class="rounded-full bg-mist px-2 py-0.5 text-[0.65rem] font-bold tracking-widest text-blue-strong uppercase">{{ text.suggested }}</span>
          }
        </div>
        <p [id]="id() + '-desc'" class="text-[0.85rem] leading-snug text-muted">{{ module().summary }}</p>
        <details class="group/ex text-[0.85rem]">
          <summary class="w-fit cursor-pointer list-none font-semibold text-blue-strong hover:underline [&::-webkit-details-marker]:hidden">
            <span aria-hidden="true" class="mr-1 inline-block transition-transform duration-160 group-open/ex:rotate-90">›</span>{{ example }}
          </summary>
          <p class="mt-1.5 animate-[fade-in_200ms_ease-out_both] rounded-sm border-l-2 border-blue bg-mist px-3 py-2 leading-snug text-ink">{{ module().example }}</p>
        </details>
        <p class="text-[0.85rem] font-semibold text-ink">+ {{ price() }} <span class="font-normal text-muted">{{ perMonth }}</span></p>
      </div>
      <button
        [id]="id()"
        type="button"
        role="switch"
        [attr.aria-checked]="on()"
        [attr.aria-describedby]="id() + '-desc'"
        (click)="toggled.emit(module().id)"
        [class]="'relative mt-0.5 h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-brand ' + (on() ? 'bg-blue' : 'bg-[#d4d4d8]')"
      >
        <span class="sr-only">{{ on() ? text.on : text.off }}</span>
        <span aria-hidden="true" [class]="'absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform duration-200 ease-brand ' + (on() ? 'translate-x-5' : '')"></span>
      </button>
    </div>
  `,
})
export class ModuleSwitch {
  readonly module = input.required<PlanModule>()
  readonly on = input(false)
  readonly suggested = input(false)
  readonly toggled = output<string>()
  protected readonly text = toggle
  protected readonly example = wizard.example
  protected readonly perMonth = pricing.perMonth
  protected readonly id = computed(() => `mod-${this.module().id}`)
  protected readonly price = computed(() => formatColones(modulePrice(this.module().id)))
}
