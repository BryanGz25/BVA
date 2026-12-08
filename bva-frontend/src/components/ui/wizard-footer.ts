import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { wizard } from '../../content/es'
import { useConfirm } from '../../hooks/useWizardUi'

/** Pie del asistente: aviso de guardado y "Empezar de nuevo", que pide confirmación antes de borrar. */
@Component({
  selector: 'bva-wizard-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-tour]': 'tourTarget()',
    class: 'flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-[0.8rem] text-muted',
  },
  template: `
    @if (confirm.asking()) {
      <div
        role="alertdialog"
        [attr.aria-label]="text.restartConfirm"
        class="flex w-full flex-wrap items-center gap-3 animate-[fade-in_200ms_ease-out_both]"
      >
        <span class="font-semibold text-ink">{{ text.restartConfirm }}</span>
        <button type="button" (click)="confirm.confirm()" [class]="link + ' text-error'">{{ text.restartYes }}</button>
        <button type="button" (click)="confirm.cancel()" [class]="link + ' hover:text-ink'">{{ text.restartNo }}</button>
      </div>
    } @else {
      <span>{{ savedLabel() }}</span>
      <button type="button" (click)="confirm.ask()" [class]="link + ' hover:text-ink'">{{ restartLabel() }}</button>
    }
  `,
})
export class WizardFooter {
  readonly savedLabel = input.required<string>()
  readonly restartLabel = input.required<string>()
  /** Marca para el recorrido guiado (data-tour). */
  readonly tourTarget = input<string>()
  readonly restart = output<void>()
  protected readonly text = wizard
  protected readonly link = 'cursor-pointer font-semibold underline underline-offset-4'
  protected readonly confirm = useConfirm(() => this.restart.emit())
}
