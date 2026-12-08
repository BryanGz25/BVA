import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'

const SIZE_CLASS = {
  sm: 'border-y-[5px] border-l-8',
  md: 'border-y-[7px] border-l-11',
  lg: 'border-y-10 border-l-16',
} as const

const TONE_CLASS = {
  blue: 'text-blue',
  line: 'text-line',
  white: 'text-white',
} as const

/** Pequeño triángulo de play de marca (decorativo). `tone="line"` gris, `tone="blue"` azul. */
@Component({
  selector: 'bva-play-marker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()', 'aria-hidden': 'true' },
  template: ``,
})
export class PlayMarker {
  readonly tone = input<keyof typeof TONE_CLASS>('blue')
  readonly size = input<keyof typeof SIZE_CLASS>('md')
  readonly className = input('')
  protected readonly classes = computed(
    () =>
      `inline-block h-0 w-0 border-y-transparent border-l-current transition-[transform,color] duration-160 ease-brand ${SIZE_CLASS[this.size()]} ${TONE_CLASS[this.tone()]} ${this.className()}`.trim(),
  )
}
