import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { admin } from '../../content/es'

/** Interruptor pequeño entre modo claro y oscuro: un sol o una luna dentro de la perilla. */
@Component({
  selector: 'bva-admin-theme-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <button
      type="button"
      role="switch"
      [attr.aria-checked]="isDark()"
      [attr.aria-label]="text.label"
      [attr.title]="isDark() ? text.dark : text.light"
      (click)="toggled.emit()"
      class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-edge bg-edge transition-colors duration-300"
    >
      <span
        aria-hidden="true"
        [class]="'absolute top-0.5 left-0.5 grid size-4.5 place-items-center rounded-full bg-surface text-dim shadow-sm transition-transform duration-300 ease-brand ' + (isDark() ? 'translate-x-5' : 'translate-x-0')"
      >
        @if (isDark()) {
          <svg viewBox="0 0 16 16" class="size-3" fill="currentColor"><path d="M6.2 1.5a6.5 6.5 0 1 0 8.3 8.3A5.5 5.5 0 0 1 6.2 1.5Z" /></svg>
        } @else {
          <svg viewBox="0 0 16 16" class="size-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
            <circle cx="8" cy="8" r="3" />
            <path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1 1M12 12l1 1M3 13l1-1M12 4l1-1" />
          </svg>
        }
      </span>
    </button>
  `,
})
export class AdminThemeSwitch {
  readonly isDark = input.required<boolean>()
  readonly toggled = output<void>()
  protected readonly text = admin.theme
}
