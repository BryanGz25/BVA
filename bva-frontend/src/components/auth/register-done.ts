import { ChangeDetectionStrategy, Component, computed, input, viewChild, ElementRef } from '@angular/core'
import { Button } from '../ui/button'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { PATHS } from '../../routing/paths'
import { account } from '../../content/es'
import type { RegisterReply } from '../../services/accountService'

// La fecha llega como AAAA-MM-DD: se muestra en UTC para que no cambie de día.
const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** Confirmación del registro: ingresa con su correo y su contraseña. */
@Component({
  selector: 'bva-register-done',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <div #box tabindex="-1" role="status" class="flex flex-col gap-3 outline-none">
      <h2 class="font-display text-xl font-semibold">{{ text.doneTitle }}</h2>
      <p>{{ message() }}</p>
      <p class="text-sm text-muted">{{ text.doneHint }}</p>
      <bva-button [to]="login" className="self-start">{{ text.goLogin }}</bva-button>
    </div>
  `,
})
export class RegisterDone {
  readonly tenant = input.required<RegisterReply['tenant']>()
  private readonly box = viewChild<ElementRef<HTMLDivElement>>('box')
  protected readonly text = account.register
  protected readonly login = PATHS.login
  protected readonly message = computed(() => this.text.done(this.tenant().name, DATE.format(new Date(this.tenant().trialEndsAt))))
  constructor() {
    useFocusOnMount(() => this.box()?.nativeElement)
  }
}
