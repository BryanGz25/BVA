import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { ChoiceTile } from '../../ui/choice-tile'
import { blankPreview, clientSite } from '../../../content/es'
import { fontFamily, type Draft } from '../../../utils/blankPreview'
import type { StepActions } from './step-types'

const { colors } = blankPreview

/** Paso 3: color de la marca (seis sugeridos u otro cualquiera) y letra de los títulos. */
@Component({
  selector: 'bva-step-colors',
  imports: [ChoiceTile],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  template: `
    <div role="group" [attr.aria-label]="fields.color" class="flex flex-col gap-3">
      <span aria-hidden="true" class="text-[0.9rem] font-semibold">{{ fields.color }}</span>
      <div class="flex flex-wrap items-center gap-3">
        @for (color of colors; track color.value) {
          <bva-choice-tile
            [label]="color.label"
            [selected]="draft().color.toLowerCase() === color.value"
            (picked)="actions().setField('color', color.value)"
            className="flex flex-col items-center gap-1.5 p-2 pb-1.5 [&>span:last-child]:top-0 [&>span:last-child]:right-0"
          >
            <span aria-hidden="true" class="block size-10 rounded-full" [style.background]="color.value"></span>
            <span aria-hidden="true" class="text-[0.7rem] font-semibold text-muted">{{ color.label }}</span>
          </bva-choice-tile>
        }
        <label
          [class]="'flex cursor-pointer flex-col items-center gap-1.5 rounded-md border p-2 pb-1.5 has-focus-visible:outline-2 has-focus-visible:outline-blue ' + (custom() ? 'border-blue shadow-[0_0_0_3px_rgba(47,91,255,0.18)]' : 'border-line hover:border-ink')"
        >
          <span aria-hidden="true" class="block size-10 rounded-full bg-[conic-gradient(#f43f5e,#f59e0b,#22c55e,#06b6d4,#6366f1,#d946ef,#f43f5e)]"></span>
          <span class="text-[0.7rem] font-semibold text-muted">{{ fields.customColor }}</span>
          <input type="color" [value]="draft().color" (input)="actions().setField('color', val($event))" class="sr-only" />
        </label>
      </div>
    </div>

    <div role="group" [attr.aria-label]="site.layoutLabel" class="flex flex-col gap-3">
      <span aria-hidden="true" class="text-[0.9rem] font-semibold">{{ site.layoutLabel }}</span>
      <div class="grid grid-cols-3 gap-2.5 max-[420px]:grid-cols-1">
        @for (l of site.layouts; track l.id) {
          <bva-choice-tile [selected]="draft().layout === l.id" (picked)="actions().setField('layout', l.id)" className="flex flex-col gap-1 px-3.5 py-3 pr-7">
            <span class="font-semibold">{{ l.label }}</span>
            <span class="text-[0.75rem] leading-snug text-muted">{{ l.hint }}</span>
          </bva-choice-tile>
        }
      </div>
    </div>

    <div role="group" [attr.aria-label]="fields.font" class="flex flex-col gap-3">
      <span aria-hidden="true" class="text-[0.9rem] font-semibold">{{ fields.font }}</span>
      <div class="grid grid-cols-3 gap-3">
        @for (font of fonts; track font.id) {
          <bva-choice-tile [selected]="draft().font === font.id" (picked)="actions().setField('font', font.id)" className="flex flex-col items-start gap-1 px-4 py-3">
            <span aria-hidden="true" class="text-[1.6rem] leading-none font-bold" [style.font-family]="family(font.id)">Aa</span>
            <span class="text-[0.8rem] font-semibold text-muted">{{ font.label }}</span>
          </bva-choice-tile>
        }
      </div>
    </div>
  `,
})
export class StepColors {
  readonly draft = input.required<Draft>()
  readonly actions = input.required<StepActions>()
  protected readonly fields = blankPreview.fields
  protected readonly colors = colors
  protected readonly fonts = blankPreview.fonts
  protected readonly site = clientSite
  protected readonly custom = computed(() => !colors.some((c) => c.value === this.draft().color.toLowerCase()))
  protected family(id: string) {
    return fontFamily(id as never)
  }
  protected val(event: Event) {
    return (event.target as HTMLInputElement).value
  }
}
