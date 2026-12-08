import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { BLOCKS, type BlankBlockId } from '../../../config/blocks'
import { blocks } from '../../../content/es'

const ICON_BTN =
  'grid size-9 cursor-pointer place-items-center rounded-sm border border-line bg-white text-[0.9rem] hover:border-ink disabled:cursor-not-allowed disabled:opacity-30'

/** Una sección en la lista del paso «Secciones»: orden, visibilidad, plan y edición. */
@Component({
  selector: 'bva-block-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <li [class]="'flex flex-col gap-3 rounded-md border p-3.5 transition-[border-color,background-color,opacity] duration-200 ' + (editing() ? 'border-blue bg-[rgba(47,91,255,0.04)]' : 'border-line bg-white') + (visible() ? '' : ' opacity-75')">
      <div class="flex items-start gap-3">
        <div class="flex shrink-0 flex-col gap-1">
          <button type="button" [class]="iconBtn" (click)="move.emit(-1)" [disabled]="!canUp()" [attr.aria-label]="text.up(info().name)"><span aria-hidden="true">↑</span></button>
          <button type="button" [class]="iconBtn" (click)="move.emit(1)" [disabled]="!canDown()" [attr.aria-label]="text.down(info().name)"><span aria-hidden="true">↓</span></button>
        </div>
        <div class="flex min-w-0 flex-1 flex-col gap-1">
          <p class="flex flex-wrap items-center gap-2 font-semibold">
            {{ info().name }}
            @if (fixed()) { <span class="rounded-full bg-mist px-2 py-0.5 text-[0.7rem] font-semibold text-muted">{{ text.fixed }}</span> }
            @if (custom()) { <span class="rounded-full bg-[rgba(15,118,110,0.1)] px-2 py-0.5 text-[0.7rem] font-semibold text-success">{{ text.own }}</span> }
            @if (!allowed()) { <span class="rounded-full bg-ink px-2 py-0.5 text-[0.7rem] font-semibold text-white">🔒 {{ text.locked(planName()) }}</span> }
          </p>
          <p class="text-[0.82rem] leading-snug text-muted">{{ info().text }}</p>
          <div class="flex flex-wrap gap-2 pt-1">
            @if (!allowed()) {
              @if (upgradable()) {
                <button type="button" (click)="upgrade.emit()" class="min-h-9 cursor-pointer rounded-md border border-ink px-3 text-[0.8rem] font-semibold hover:bg-ink hover:text-white">{{ text.upgrade(planName()) }}</button>
              }
            } @else if (on() && action(); as a) {
              <button type="button" (click)="actionClick.emit()" [attr.aria-expanded]="editing()" class="min-h-9 cursor-pointer rounded-md border border-line px-3 text-[0.8rem] font-semibold hover:border-ink">{{ a.label }}</button>
            }
          </div>
        </div>
        @if (!fixed() && allowed()) {
          <button
            type="button"
            role="switch"
            [attr.aria-checked]="on()"
            [attr.aria-label]="(on() ? text.hide : text.show) + ': ' + info().name"
            (click)="toggle.emit()"
            [class]="'relative mt-1 h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ' + (on() ? 'bg-blue' : 'bg-muted-on-dark')"
          ><span aria-hidden="true" [class]="'absolute top-1 size-5 rounded-full bg-white shadow transition-[left] duration-200 ease-brand ' + (on() ? 'left-6' : 'left-1')"></span></button>
        }
      </div>
      <ng-content />
    </li>
  `,
})
export class BlockRow {
  readonly id = input.required<BlankBlockId>()
  readonly on = input.required<boolean>()
  /** El plan actual incluye el bloque. */
  readonly allowed = input.required<boolean>()
  /** Nombre del plan que lo incluye (para el candado). */
  readonly planName = input.required<string>()
  readonly canUp = input.required<boolean>()
  readonly canDown = input.required<boolean>()
  /** El editor de textos está abierto. */
  readonly editing = input(false)
  /** Contenido propio (no el de ejemplo). */
  readonly custom = input(false)
  /** Sin escuchar `upgrade`, el candado solo informa (p. ej. en el panel de administración). */
  readonly upgradable = input(false)
  /** Botón de la derecha: «Editar textos» o «Ir al paso». */
  readonly action = input<{ label: string }>()
  readonly toggle = output<void>()
  readonly move = output<-1 | 1>()
  readonly upgrade = output<void>()
  readonly actionClick = output<void>()
  protected readonly text = blocks
  protected readonly iconBtn = ICON_BTN
  protected readonly info = computed(() => blocks.items[this.id()])
  protected readonly fixed = computed(() => Boolean(BLOCKS[this.id()].fixed))
  protected readonly visible = computed(() => this.on() && this.allowed())
}
