import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { initials, type LogoShape } from '../../utils/blankPreview'

/**
 * Logo del negocio en la vista previa: la imagen subida o, sin ella, las iniciales
 * sobre el color de marca (variables --pv-accent y --pv-on-accent del contenedor).
 */
@Component({
  selector: 'bva-preview-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (url()) {
      <img
        [src]="url()"
        alt=""
        [style.width.px]="size()"
        [style.height.px]="size()"
        [style.font-size.px]="fontSize()"
        [class]="'shrink-0 border border-[rgba(0,0,0,0.08)] bg-white object-contain ' + radius()"
      />
    } @else {
      <span
        aria-hidden="true"
        [style.width.px]="size()"
        [style.height.px]="size()"
        [style.font-size.px]="fontSize()"
        [class]="'grid shrink-0 place-items-center bg-(--pv-accent,#2f5bff) font-bold leading-none text-(--pv-on-accent,#fff) transition-colors duration-520 ease-brand ' + radius()"
        >{{ letters() }}</span
      >
    }
  `,
})
export class PreviewLogo {
  readonly name = input.required<string>()
  readonly url = input.required<string | null>()
  readonly shape = input.required<LogoShape>()
  readonly size = input.required<number>()
  protected readonly radius = computed(() => (this.shape() === 'circle' ? 'rounded-full' : 'rounded-[22%]'))
  protected readonly fontSize = computed(() => Math.round(this.size() * 0.38))
  protected readonly letters = computed(() => initials(this.name()))
}
