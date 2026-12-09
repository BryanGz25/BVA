import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { login } from '../../content/es'

/** «Continuar con Google». Solo se muestra si la API tiene Google configurado (lo decide el padre). */
@Component({
  selector: 'bva-google-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4' },
  template: `
    <div class="flex items-center gap-3 text-[0.8rem] text-muted" aria-hidden="true">
      <span class="h-px flex-1 bg-line"></span>{{ text.or }}<span class="h-px flex-1 bg-line"></span>
    </div>
    <button
      type="button"
      [disabled]="disabled()"
      (click)="chosen.emit()"
      class="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-md border border-muted-on-dark bg-white px-6 text-[0.975rem] font-semibold text-ink transition-[background-color,border-color] duration-160 ease-brand hover:border-ink hover:bg-mist disabled:cursor-progress disabled:opacity-70"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" class="size-5">
        <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.87c2.27-2.09 3.57-5.17 3.57-8.81Z" />
        <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.09A12 12 0 0 0 12 24Z" />
        <path fill="#FBBC05" d="M5.27 14.28a7.2 7.2 0 0 1 0-4.56V6.63H1.27a12 12 0 0 0 0 10.74l4-3.09Z" />
        <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.63l4 3.09C6.22 6.86 8.87 4.75 12 4.75Z" />
      </svg>
      {{ text.button }}
    </button>
  `,
})
export class GoogleButton {
  readonly disabled = input(false)
  readonly chosen = output<void>()
  protected readonly text = login.google
}
