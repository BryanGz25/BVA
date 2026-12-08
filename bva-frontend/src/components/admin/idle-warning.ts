import { ChangeDetectionStrategy, Component, ElementRef, input, output, viewChild } from '@angular/core'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { session as text } from '../../content/es'

/** Aviso del último minuto antes de cerrar la sesión por inactividad. */
@Component({
  selector: 'bva-idle-warning',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'fixed inset-0 z-95 grid place-items-center bg-[rgba(10,10,11,0.6)] p-4 backdrop-blur-sm' },
  template: `
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="idle-title"
      aria-describedby="idle-text"
      class="flex w-full max-w-105 animate-[rise_320ms_var(--ease-brand)_both] flex-col gap-4 rounded-lg bg-white p-6 text-ink shadow-2xl"
    >
      <p id="idle-title" class="font-display text-[1.25rem] font-bold">{{ text.warnTitle }}</p>
      <p id="idle-text" class="text-muted">{{ text.warnText(secondsLeft()) }}</p>
      <div aria-hidden="true" class="h-1.5 overflow-hidden rounded-full bg-line">
        <div class="h-full rounded-full bg-blue transition-[width] duration-1000 ease-linear" [style.width.%]="(secondsLeft() / 60) * 100"></div>
      </div>
      <div class="flex flex-wrap justify-end gap-2">
        <button type="button" (click)="leave.emit()" class="min-h-11 cursor-pointer rounded-md border border-line px-4 font-semibold hover:bg-mist">{{ text.leave }}</button>
        <button #stay type="button" (click)="stayConnected.emit()" class="min-h-11 cursor-pointer rounded-md bg-blue px-4 font-semibold text-white hover:bg-blue-strong">{{ text.stay }}</button>
      </div>
    </div>
  `,
})
export class IdleWarning {
  readonly secondsLeft = input.required<number>()
  readonly stayConnected = output<void>()
  readonly leave = output<void>()
  private readonly stay = viewChild<ElementRef<HTMLButtonElement>>('stay')
  protected readonly text = text
  constructor() {
    useFocusOnMount(() => this.stay()?.nativeElement)
  }
}
