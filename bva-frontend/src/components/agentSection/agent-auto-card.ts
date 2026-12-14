import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { BTN_LINE, BTN_MAIN, formatMoment } from '../admin/live-ui'
import type { AgentScheduleState } from '../../hooks/useAgentSchedule'
import { describeSlot } from '../../utils/agentSchedule'
import { agentSections } from '../../content/es'

const TONE: Record<string, string> = {
  ok: 'bg-[rgba(15,118,110,0.12)] text-success',
  revisar: 'bg-[rgba(245,158,11,0.15)] text-[#92400e]',
  error: 'bg-[rgba(196,35,31,0.1)] text-error',
  skipped: 'bg-subtle text-dim',
}

/**
 * Trabajo automático de un agente: encendido o apagado, su horario, el próximo turno y lo que hizo en
 * el último. Si envía WhatsApp, un segundo interruptor (apagado de entrada) para enviarlos sin revisión.
 */
@Component({
  selector: 'bva-agent-auto-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-4' },
  template: `
    @if (a().schedule(); as sc) {
      <div class="flex flex-wrap items-center justify-between gap-3">
        <p class="m-0 flex min-w-0 flex-1 basis-72 items-center gap-2 text-sm">
          <span class="inline-block size-2.5 shrink-0 rounded-full" [class]="sc.enabled ? 'bg-success animate-pulse' : 'bg-dim'" aria-hidden="true"></span>
          {{ sc.enabled ? text.on : text.off }}
        </p>
        @if (canManage()) {
          <button type="button" [class]="sc.enabled ? line : main" [disabled]="a().saving() !== null" [attr.aria-pressed]="sc.enabled" (click)="a().toggle('enabled')">
            {{ a().saving() === 'enabled' ? text.saving : sc.enabled ? text.turnOff : text.turnOn }}
          </button>
        }
      </div>
      <dl class="m-0 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt class="text-xs font-semibold text-dim">{{ text.when }}</dt>
          <dd class="m-0">{{ when() }}</dd>
        </div>
        @if (sc.enabled && sc.nextRunAt) {
          <div>
            <dt class="text-xs font-semibold text-dim">{{ text.next }}</dt>
            <dd class="m-0">{{ moment(sc.nextRunAt) }}</dd>
          </div>
        }
      </dl>
      <div class="grid gap-2 rounded-md border border-edge p-3 text-sm">
        <p class="m-0 text-xs font-semibold text-dim">{{ text.last }}</p>
        @if (sc.lastAt && sc.lastStatus) {
          <p class="m-0 flex flex-wrap items-center gap-2">
            <span class="text-dim">{{ moment(sc.lastAt) }}</span>
            <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-semibold ' + tone[sc.lastStatus]">{{ text.statuses[sc.lastStatus] }}</span>
          </p>
          @if (sc.lastNote) {
            <p class="m-0">{{ sc.lastNote }}</p>
          }
          @if (sc.lastRunId) {
            <button type="button" [class]="line + ' justify-self-start'" (click)="view.emit(sc.lastRunId)">{{ text.seeResult }}</button>
          }
        } @else {
          <p class="m-0 text-dim">{{ text.never }}</p>
        }
      </div>
      @if (sc.canAutoSend) {
        <div class="grid gap-2 rounded-md border p-3 text-sm" [class]="sc.autoSend ? 'border-amber-500/50 bg-amber-500/10' : 'border-edge'">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="m-0 font-semibold">{{ text.whatsappTitle }}</p>
            @if (canManage()) {
              <button type="button" [class]="line" [disabled]="a().saving() !== null || !sc.enabled" [attr.aria-pressed]="sc.autoSend" (click)="a().toggle('autoSend')">
                {{ a().saving() === 'autoSend' ? text.saving : sc.autoSend ? text.turnOff : text.turnOn }}
              </button>
            }
          </div>
          <p class="m-0 text-dim">{{ sc.autoSend ? text.whatsappOn : text.whatsappOff }}</p>
          @if (!sc.autoSend && canManage()) {
            <p class="m-0 text-xs text-dim">{{ text.whatsappWarn }}</p>
          }
        </div>
      }
      @if (!canManage()) {
        <p class="m-0 text-xs text-dim">{{ text.manageOnly }}</p>
      }
      @if (a().error()) {
        <p role="alert" class="m-0 text-sm text-error">{{ a().error() }}</p>
      }
    } @else if (a().loaded()) {
      <p class="m-0 text-sm text-dim">{{ bot() ? text.bot : text.manual }}</p>
    }
  `,
})
export class AgentAutoCard {
  readonly a = input.required<AgentScheduleState>()
  readonly canManage = input(false)
  /** Atención y Preguntas frecuentes: responden solos por WhatsApp, sin horario. */
  readonly bot = input(false)
  readonly view = output<string>()
  protected readonly text = agentSections.auto
  protected readonly line = BTN_LINE
  protected readonly main = BTN_MAIN
  protected readonly tone = TONE
  protected readonly moment = formatMoment
  protected readonly when = computed(() => {
    const sc = this.a().schedule()
    return sc ? describeSlot(sc.slot) : ''
  })
}
