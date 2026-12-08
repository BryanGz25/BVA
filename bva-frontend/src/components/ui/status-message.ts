import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'

type Tone = 'neutral' | 'ok' | 'error'

const TONE_CLASS: Record<Tone, string> = {
  neutral: 'text-muted',
  ok: 'text-success',
  error: 'text-error',
}

/** Mensaje de estado de un formulario, anunciado en vivo a lectores de pantalla. */
@Component({
  selector: 'bva-status-message',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `<p [class]="classes()" role="status" aria-live="polite"><ng-content /></p>`,
})
export class StatusMessage {
  readonly tone = input<Tone>('neutral')
  protected readonly classes = computed(
    () => `min-w-0 flex-[1_1_220px] text-[0.925rem] ${TONE_CLASS[this.tone()]}`,
  )
}
