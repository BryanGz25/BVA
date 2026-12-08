import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { TextInput } from '../../ui/text-input'
import { ChoiceTile } from '../../ui/choice-tile'
import { ImagePicker } from '../../ui/image-picker'
import { PreviewLogo } from '../../ui/preview-logo'
import { blankPreview, modularPlan } from '../../../content/es'
import { displayName, type PanelStyle } from '../../../utils/modularPlan'
import type { ModularPlanApi } from '../../../hooks/useModularPlan'
import type { LocalImage } from '../../../hooks/useLocalImage'

/** Paso 4: logo, nombre, color y estilo del panel. Todo se ve al instante en la vista previa. */
@Component({
  selector: 'bva-plan-step-brand',
  imports: [TextInput, ChoiceTile, ImagePicker, PreviewLogo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  template: `
    <bva-text-input id="plan-brand" name="brandName" [label]="brand.name" [placeholder]="name()" [value]="state().brandName" (valueChange)="api().actions.setBrandName($event)" autocomplete="organization" />
    <bva-image-picker [image]="logo()" [label]="brand.logo" [uploadLabel]="brand.logoButton" [replaceLabel]="brand.logoReplace" [removeLabel]="brand.logoRemove">
      <bva-preview-logo [name]="name()" [url]="logo().url()" shape="square" [size]="56" />
    </bva-image-picker>
    <div role="group" [attr.aria-label]="brand.color" class="flex flex-col gap-3">
      <span aria-hidden="true" class="text-[0.9rem] font-semibold">{{ brand.color }}</span>
      <div class="flex flex-wrap gap-2.5">
        @for (color of colors; track color.value) {
          <bva-choice-tile [label]="color.label" [selected]="state().color === color.value" (picked)="api().actions.setColor(color.value)" className="p-1.5 [&>span:last-child]:-top-1 [&>span:last-child]:-right-1">
            <span aria-hidden="true" class="block size-9 rounded-full" [style.background]="color.value"></span>
          </bva-choice-tile>
        }
        <label [class]="'grid cursor-pointer place-items-center rounded-md border p-1.5 has-focus-visible:outline-2 has-focus-visible:outline-blue ' + (custom() ? 'border-blue shadow-[0_0_0_3px_rgba(47,91,255,0.18)]' : 'border-line hover:border-ink')">
          <span aria-hidden="true" class="block size-9 rounded-full bg-[conic-gradient(#f43f5e,#f59e0b,#22c55e,#06b6d4,#6366f1,#d946ef,#f43f5e)]"></span>
          <span class="sr-only">{{ brand.customColor }}</span>
          <input type="color" [value]="state().color" (input)="api().actions.setColor(val($event))" class="sr-only" />
        </label>
      </div>
    </div>
    <div role="group" [attr.aria-label]="brand.style" class="flex flex-col gap-3">
      <span aria-hidden="true" class="text-[0.9rem] font-semibold">{{ brand.style }}</span>
      <div class="grid grid-cols-2 gap-3">
        @for (style of styles; track style) {
          <bva-choice-tile [selected]="state().panelStyle === style" (picked)="api().actions.setPanelStyle(style)" className="flex items-center gap-3 p-3 pr-8">
            <span aria-hidden="true" [class]="'flex h-9 w-12 overflow-hidden rounded-sm border border-line ' + (style === 'oscuro' ? 'bg-mist' : 'bg-white')">
              <span [class]="'w-4 ' + (style === 'oscuro' ? 'bg-ink' : 'bg-mist')"></span>
            </span>
            <span class="text-[0.9rem] font-semibold">{{ brand.styles[style] }}</span>
          </bva-choice-tile>
        }
      </div>
    </div>
  `,
})
export class PlanStepBrand {
  readonly api = input.required<ModularPlanApi>()
  readonly logo = input.required<LocalImage>()
  protected readonly brand = modularPlan.brand
  protected readonly colors = blankPreview.colors
  protected readonly styles: PanelStyle[] = ['oscuro', 'claro']
  protected readonly state = computed(() => this.api().state())
  protected readonly name = computed(() => displayName(this.state()))
  protected readonly custom = computed(() => !blankPreview.colors.some((c) => c.value === this.state().color))
  protected val(event: Event) {
    return (event.target as HTMLInputElement).value
  }
}
