import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { LucideCheck, LucideLock, LucideLockOpen } from '@lucide/angular'
import { PanelMain } from './panel-main'
import { PanelSidebar } from './panel-sidebar'
import { useSpotlight } from '../../../hooks/useSpotlight'
import { litStages, type PassView } from '../../../utils/authPass'
import { login } from '../../../content/es'

const text = login.pass

/** Cuánta oscuridad queda sobre el panel según las partes encendidas (0 a 3). */
const DARKNESS = ['opacity-90', 'opacity-70', 'opacity-45', 'opacity-0'] as const

const STATUS_DOT: Record<PassView['status'], string> = {
  idle: 'bg-muted-on-dark',
  ready: 'bg-(--pass)',
  sending: 'bg-(--pass) animate-pulse',
  ok: 'bg-[#4ade80]',
  error: 'bg-[#f87171]',
}

/**
 * «Su panel, encendiéndose»: una miniatura del panel de BVA apagada en la oscuridad. El mouse la
 * recorre como una linterna y cada dato que se escribe enciende una parte (marca, saludo, cifras).
 * Al enviar la cruza un barrido; si entra, se enciende entera; si falla, parpadea en rojo.
 * Repite lo que dice el formulario, por eso es decorativa para lectores de pantalla.
 */
@Component({
  selector: 'bva-panel-ignition',
  imports: [PanelMain, PanelSidebar, LucideCheck, LucideLock, LucideLockOpen],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', class: 'flex animate-pass-in flex-col gap-3', '[style.--pass]': 'view().color' },
  template: `
    <div
      (pointermove)="spot.onPointerMove($event)"
      (pointerleave)="spot.onPointerLeave($event)"
      [class]="'relative isolate overflow-hidden rounded-[22px] border bg-ink-soft shadow-[0_40px_120px_-40px_var(--pass)] transition-shadow duration-520 ' + mood()"
    >
      <div class="flex items-center gap-3 border-b border-white/10 bg-black/40 px-4 py-2.5">
        <span class="flex gap-1.5">
          <span class="size-2.5 rounded-full bg-white/15"></span>
          <span class="size-2.5 rounded-full bg-white/15"></span>
          <span class="size-2.5 rounded-full bg-white/15"></span>
        </span>
        <p class="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-white/5 px-3 py-1 font-mono text-[0.75rem] text-muted-on-dark">
          @if (ok()) {
            <svg lucideLockOpen class="size-3.5 shrink-0 text-[#4ade80]"></svg>
          } @else {
            <svg lucideLock class="size-3.5 shrink-0"></svg>
          }
          <span class="truncate">
            {{ view().host }}
            @if (view().host.endsWith('/')) {
              <span class="text-white">{{ view().slug || text.placeholderSlug }}</span>
            }
          </span>
          @if (!ok() && view().status !== 'sending') {
            <span class="-ml-1.5 h-3.5 w-px bg-white animate-caret"></span>
          }
        </p>
        @if (view().badge) {
          <span class="shrink-0 rounded-full bg-(--pass) px-2.5 py-1 text-[0.65rem] font-bold text-white">{{ view().badge }}</span>
        }
      </div>

      <div class="relative flex gap-3 p-4 max-[560px]:p-3">
        <bva-panel-sidebar [view]="view()" [on]="lit() >= 1" />
        <bva-panel-main [view]="view()" [lit]="lit()" />

        <!-- Oscuridad con un hueco que sigue al mouse: deja ver el panel apagado. -->
        <span
          [class]="'pointer-events-none absolute inset-0 bg-ink transition-opacity duration-700 mask-[radial-gradient(circle_180px_at_var(--spot-x,50%)_var(--spot-y,45%),transparent_30%,black_100%)] ' + darkness()"
        ></span>
        @if (view().status === 'error') {
          <span class="pointer-events-none absolute inset-0 bg-[#f87171]/10 animate-ignite"></span>
        }
        @if (view().status === 'sending') {
          <span class="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.16),transparent)] animate-sweep"></span>
        }
        @if (ok()) {
          <span class="pointer-events-none absolute inset-0 grid place-items-center">
            <span class="flex items-center gap-2 rounded-full bg-[#4ade80] px-4 py-2 text-[0.85rem] font-bold text-ink shadow-[0_0_40px_-4px_#4ade80] animate-rise">
              <svg lucideCheck class="size-4" [strokeWidth]="3"></svg>
              {{ text.panel.on }}
            </span>
          </span>
        }
      </div>
    </div>

    <div class="flex items-center justify-between gap-3 px-1 text-[0.8rem]">
      <span class="flex items-center gap-2 font-semibold">
        <span [class]="'size-2 rounded-full ' + dot()"></span>
        {{ text.states[view().status] }}
      </span>
      <span class="text-right text-muted-on-dark max-[960px]:hidden">{{ text.secure }}</span>
    </div>
    <p class="px-1 text-[0.75rem] text-muted-on-dark/80 max-[960px]:hidden">{{ text.panel.hint }}</p>
  `,
})
export class PanelIgnition {
  readonly view = input.required<PassView>()
  protected readonly text = text
  protected readonly spot = useSpotlight()
  protected readonly lit = computed(() => litStages(this.view()))
  protected readonly ok = computed(() => this.view().status === 'ok')
  protected readonly darkness = computed(() => DARKNESS[this.lit()])
  protected readonly dot = computed(() => STATUS_DOT[this.view().status])
  protected readonly mood = computed(() => {
    const status = this.view().status
    return status === 'error'
      ? 'animate-shake border-[#f87171]/60'
      : status === 'ok'
        ? 'animate-granted border-[#4ade80]/50'
        : 'border-white/10'
  })
}
