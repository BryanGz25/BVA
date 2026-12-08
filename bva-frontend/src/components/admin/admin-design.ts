import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { admin, blankPreview, clientSite } from '../../content/es'
import type { DemoTenant } from '../../config/adminDemo'

const CHIP = 'min-h-10 cursor-pointer rounded-md border px-3 text-sm font-semibold transition-colors'
const chip = (on: boolean) => `${CHIP} ${on ? 'border-blue bg-blue text-white' : 'border-edge hover:border-fg'}`

/** Diseño de la página de la empresa: estilo, color de marca y letra de los títulos. */
@Component({
  selector: 'bva-admin-design',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-5">
      <fieldset>
        <legend class="mb-2 text-sm font-semibold">{{ text.layout }}</legend>
        <div class="grid gap-2 sm:grid-cols-3">
          @for (l of layouts; track l.id) {
            <button type="button" [attr.aria-pressed]="layout() === l.id" (click)="changed.emit({ layout: l.id })" [class]="'flex flex-col items-start gap-0.5 py-2 text-left ' + chip(layout() === l.id)">
              {{ l.label }}
              <span [class]="'text-xs font-normal ' + (layout() === l.id ? 'text-white/80' : 'text-dim')">{{ l.hint }}</span>
            </button>
          }
        </div>
      </fieldset>
      <fieldset>
        <legend class="mb-2 text-sm font-semibold">{{ text.color }}</legend>
        <div class="flex flex-wrap items-center gap-2">
          @for (c of colors; track c.value) {
            <button type="button" [attr.aria-label]="c.label" [attr.aria-pressed]="tenant().site.color === c.value" (click)="changed.emit({ color: c.value })" [class]="'size-9 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 ' + (tenant().site.color === c.value ? 'border-fg ring-2 ring-blue ring-offset-2' : 'border-white shadow')" [style.background]="c.value"></button>
          }
          <label class="flex items-center gap-2 text-xs text-dim">
            <input type="color" [value]="tenant().site.color" (input)="changed.emit({ color: $any($event.target).value })" class="size-9 cursor-pointer rounded-md border border-edge" />
            {{ customColor }}
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend class="mb-2 text-sm font-semibold">{{ text.font }}</legend>
        <div class="flex flex-wrap gap-2">
          @for (f of fonts; track f.id) {
            <button type="button" [attr.aria-pressed]="font() === f.id" (click)="changed.emit({ font: f.id })" [class]="chip(font() === f.id)">{{ f.label }}</button>
          }
        </div>
      </fieldset>
    </div>
  `,
})
export class AdminDesign {
  readonly tenant = input.required<DemoTenant>()
  readonly changed = output<Partial<DemoTenant['site']>>()
  protected readonly text = admin.design
  protected readonly layouts = clientSite.layouts
  protected readonly colors = blankPreview.colors
  protected readonly fonts = blankPreview.fonts
  protected readonly customColor = blankPreview.fields.customColor
  protected readonly chip = chip
  protected readonly layout = computed(() => this.tenant().site.layout ?? 'clasico')
  protected readonly font = computed(() => this.tenant().site.font ?? 'moderna')
}
