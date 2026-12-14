import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'

/** Atajo dentro de un paso: un aviso corto y un botón para saltar adelante sin rellenar todo. */
@Component({
  selector: 'bva-shortcut-callout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'flex flex-wrap items-center justify-between gap-3 rounded-md border border-[rgba(15,118,110,0.3)] bg-[rgba(15,118,110,0.06)] p-4 animate-[rise_420ms_var(--ease-brand)_both]',
  },
  template: `
    <p class="text-[0.85rem] leading-snug text-ink">{{ hint() }}</p>
    <button
      type="button"
      (click)="activated.emit()"
      class="min-h-10 max-w-full cursor-pointer rounded-md bg-success px-4 text-[0.85rem] font-semibold text-white transition-[filter,transform] duration-160 hover:brightness-110 active:scale-[0.97]"
    >
      {{ label() }} →
    </button>
  `,
})
export class ShortcutCallout {
  readonly hint = input.required<string>()
  readonly label = input.required<string>()
  readonly activated = output<void>()
}
