import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'

/** Opción seleccionable del asistente (plantilla, color, letra, foto). Se anuncia como botón presionado. */
@Component({
  selector: 'bva-choice-tile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <button
      type="button"
      [attr.aria-pressed]="selected()"
      [attr.aria-label]="label()"
      (click)="picked.emit()"
      [class]="classes()"
    >
      <ng-content />
      @if (selected()) {
        <span
          aria-hidden="true"
          class="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-blue text-[0.7rem] font-bold text-white animate-[fade-in_200ms_ease-out_both]"
          >✓</span
        >
      }
    </button>
  `,
})
export class ChoiceTile {
  readonly selected = input.required<boolean>()
  readonly className = input('')
  readonly label = input<string>()
  readonly picked = output<void>()
  protected readonly classes = computed(() => {
    const tone = this.selected()
      ? 'border-blue bg-white shadow-[0_0_0_3px_rgba(47,91,255,0.18)]'
      : 'border-line bg-white hover:border-ink'
    return `relative cursor-pointer rounded-md border text-left transition-[border-color,box-shadow,transform] duration-160 ease-brand active:scale-[0.98] ${tone} ${this.className()}`
  })
}
