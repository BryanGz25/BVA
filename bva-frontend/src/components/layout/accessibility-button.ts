import { ChangeDetectionStrategy, Component } from '@angular/core'
import { useAccessibilityMenu } from '../../hooks/useAccessibilityMenu'
import type { TextSize } from '../../context/accessibility'
import { accessibility } from '../../content/es'

const SWITCH = 'flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-md px-3 text-left text-sm font-semibold hover:bg-white/8'

/**
 * Botón flotante de accesibilidad (abajo a la derecha, sobre el de WhatsApp si está): texto más grande, alto contraste, menos
 * movimiento y enlaces subrayados. Lo elegido se recuerda en este navegador.
 */
@Component({
  selector: 'bva-accessibility-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents', '(keydown.escape)': 'menu.close()' },
  template: `
    <div
      [class]="
        'fixed right-[max(1rem,env(safe-area-inset-right))] z-40 flex flex-col items-end gap-2 ' +
        (menu.raised() ? 'bottom-[calc(max(1rem,env(safe-area-inset-bottom))+5rem)]' : 'bottom-[max(1rem,env(safe-area-inset-bottom))]')
      "
    >
      @if (menu.open()) {
        <section
          id="menu-accesibilidad"
          [attr.aria-label]="text.title"
          class="w-72 max-w-[calc(100vw-2rem)] animate-[rise_200ms_var(--ease-brand)_both] rounded-lg border border-white/15 bg-ink p-3 text-white shadow-2xl"
        >
          <div class="mb-2 flex items-center justify-between gap-2 px-1">
            <h2 class="text-base font-semibold tracking-normal">{{ text.title }}</h2>
            <button type="button" (click)="menu.close()" class="min-h-9 cursor-pointer rounded-md px-2 text-sm text-white/80 hover:bg-white/8">{{ text.close }}</button>
          </div>
          <p class="m-0 px-1 text-xs font-semibold tracking-wide text-white/70 uppercase">{{ text.text }}</p>
          <div role="group" [attr.aria-label]="text.text" class="mt-1.5 mb-2 grid grid-cols-3 gap-1">
            @for (label of text.sizes; track $index) {
              <button
                type="button"
                [attr.aria-pressed]="menu.prefs().text === $index"
                (click)="menu.setText(sizeOf($index))"
                [class]="'min-h-10 cursor-pointer rounded-md border px-1 text-[0.8rem] leading-tight font-semibold ' + (menu.prefs().text === $index ? 'border-blue bg-blue' : 'border-white/15 hover:bg-white/8')"
              >{{ label }}</button>
            }
          </div>
          @for (option of options; track option.key) {
            <button type="button" role="switch" [attr.aria-checked]="menu.prefs()[option.key]" (click)="menu.flip(option.key)" [class]="switchClass">
              {{ option.label }}
              <span aria-hidden="true" [class]="'relative h-6 w-10 shrink-0 rounded-full transition-colors ' + (menu.prefs()[option.key] ? 'bg-blue' : 'bg-white/25')">
                <span [class]="'absolute top-1 size-4 rounded-full bg-white transition-[left] ' + (menu.prefs()[option.key] ? 'left-5' : 'left-1')"></span>
              </span>
            </button>
          }
          <button type="button" (click)="menu.reset()" class="mt-2 min-h-10 w-full cursor-pointer rounded-md border border-white/15 text-sm font-semibold hover:bg-white/8">{{ text.reset }}</button>
        </section>
      }
      <button
        type="button"
        (click)="menu.toggle()"
        [attr.aria-expanded]="menu.open()"
        aria-controls="menu-accesibilidad"
        [attr.aria-label]="text.open"
        [attr.title]="text.open"
        class="inline-flex size-16 cursor-pointer items-center justify-center rounded-full bg-blue text-white shadow-[0_10px_28px_-6px_rgba(47,91,255,0.65)] transition-transform duration-160 ease-brand hover:-translate-y-1 active:scale-95"
      >
        <!-- Símbolo universal de accesibilidad: la figura con brazos y piernas abiertos dentro de un círculo. -->
        <svg viewBox="0 0 24 24" aria-hidden="true" class="size-8.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10.4" stroke-width="1.5" />
          <circle cx="12" cy="6.4" r="1.75" fill="currentColor" stroke="none" />
          <path d="M6.2 9.4Q12 10.9 17.8 9.4M12 10.4V13.9L8.9 18.6M12 13.9L15.1 18.6" stroke-width="2" />
        </svg>
      </button>
    </div>
  `,
})
export class AccessibilityButton {
  protected readonly menu = useAccessibilityMenu()
  protected readonly text = accessibility
  protected readonly switchClass = SWITCH
  protected readonly options: readonly { key: 'contrast' | 'motion' | 'links'; label: string }[] = [
    { key: 'contrast', label: accessibility.contrast },
    { key: 'motion', label: accessibility.motion },
    { key: 'links', label: accessibility.links },
  ]
  protected sizeOf(index: number): TextSize {
    return index === 2 ? 2 : index === 1 ? 1 : 0
  }
}
