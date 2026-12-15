import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { LucideChevronDown, LucideDynamicIcon, LucideLogOut } from '@lucide/angular'
import { SidebarItem } from './sidebar-item'
import { PANEL_ICONS } from '../../config/panelIcons'
import { useSidebarMenu } from '../../hooks/useSidebarMenu'
import { useUid } from '../../hooks/useUid'
import { groupTabs } from '../../utils/sidebarGroups'
import { sidebar as text } from '../../content/es'
import { useActiveInView } from '../../hooks/useActiveInView'

export type SidebarTab = { id: string; label: string; group?: string }

const HEADING = 'px-3 pt-2 pb-1 text-xs font-semibold tracking-wide text-dim uppercase'

/**
 * Menú de secciones de un panel (BVA o cliente), fijo bajo la barra del panel. En computadora los
 * grupos arrancan abiertos y cada uno se puede cerrar (vuelve a abrirse al entrar a una de sus
 * secciones); en celular un botón despliega la cuadrícula con todas las secciones, sin deslizar.
 * La sección activa usa el color de acento (azul de BVA o el color de marca del cliente). Con
 * `logoutLabel`, al final va «Cerrar sesión», siempre a mano aunque se baje en la página.
 */
@Component({
  selector: 'bva-admin-sidebar',
  imports: [SidebarItem, LucideChevronDown, LucideDynamicIcon, LucideLogOut],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(keydown.escape)': 'menu.closeMenu()',
    class:
      'sticky top-[calc(var(--spacing-header)+var(--spacing-panelbar))] z-20 -mx-gutter block bg-canvas/90 px-gutter py-2 backdrop-blur-md transition-colors duration-300 lg:top-[calc(var(--spacing-header)+var(--spacing-panelbar)+1.5rem)] lg:mx-0 lg:max-h-[calc(100dvh-var(--spacing-header)-var(--spacing-panelbar)-3rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-gutter:stable] lg:[scrollbar-color:transparent_transparent] lg:hover:[scrollbar-color:var(--color-edge)_transparent] lg:focus-within:[scrollbar-color:var(--color-edge)_transparent] lg:bg-transparent lg:px-0 lg:py-0 lg:backdrop-blur-none',
  },
  template: `
    <nav [attr.aria-label]="label()">
      <div class="lg:hidden">
        <button
          type="button"
          [attr.aria-expanded]="menu.menuOpen()"
          [attr.aria-controls]="panelId"
          (click)="menu.toggleMenu()"
          class="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-edge bg-surface/90 px-4 text-sm font-semibold shadow-sm transition-colors"
        >
          <span class="flex min-w-0 items-center gap-2.5">
            @if (currentIcon(); as i) {
              <svg [lucideIcon]="i" aria-hidden="true" class="size-4 shrink-0 text-accent"></svg>
            }
            <span class="truncate">{{ current()?.label }}</span>
          </span>
          <span class="flex shrink-0 items-center gap-1 text-xs text-dim">
            {{ text.sections }}
            <svg lucideChevronDown aria-hidden="true" [class]="'size-4 transition-transform duration-200 ' + (menu.menuOpen() ? 'rotate-180' : '')"></svg>
          </span>
        </button>
        @if (menu.menuOpen()) {
          <div [id]="panelId" class="mt-2 grid max-h-[calc(100dvh-var(--spacing-header)-var(--spacing-panelbar)-5rem)] gap-2 overflow-y-auto rounded-xl border border-edge bg-surface p-2 shadow-lg">
            @for (g of groups(); track g.group ?? g.items[0]!.id) {
              <div>
                @if (g.group) {
                  <p [class]="'m-0 ' + heading">{{ g.group }}</p>
                }
                <ul class="m-0 grid list-none grid-cols-2 gap-1 p-0 sm:grid-cols-3">
                  @for (t of g.items; track t.id) {
                    <li><bva-sidebar-item [id]="t.id" [label]="t.label" [on]="t.id === active()" (selected)="choose(t.id)" /></li>
                  }
                </ul>
              </div>
            }
            @if (logoutLabel()) {
              <button type="button" (click)="logout.emit()" class="flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-md px-3 text-left text-sm font-semibold text-dim hover:bg-subtle hover:text-fg border-t border-edge"><svg lucideLogOut aria-hidden="true" class="size-4"></svg>{{ logoutLabel() }}</button>
            }
          </div>
        }
      </div>
      <ul class="m-0 hidden list-none flex-col gap-0.5 rounded-xl border border-edge bg-surface/90 p-2 shadow-[0_1px_2px_rgb(0_0_0/0.04)] backdrop-blur transition-colors duration-300 lg:flex">
        @for (g of groups(); track g.group ?? g.items[0]!.id) {
          @let open = menu.isOpen(g.group);
          @let hasActive = hasItem(g.items);
          <li>
            @if (g.group) {
              <button
                type="button"
                [attr.aria-expanded]="open"
                [attr.aria-label]="text.group(g.group, g.items.length)"
                (click)="menu.toggleGroup(g.group)"
                [class]="'flex w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left hover:bg-subtle ' + heading + (hasActive && !open ? ' text-fg' : '')"
              >
                <span class="flex items-center gap-2">
                  {{ g.group }}
                  @if (hasActive && !open) {
                    <span aria-hidden="true" class="size-1.5 rounded-full bg-accent"></span>
                  }
                </span>
                <span class="flex items-center gap-1 font-normal tracking-normal normal-case">
                  @if (!open) {
                    <span aria-hidden="true">{{ g.items.length }}</span>
                  }
                  <svg lucideChevronDown aria-hidden="true" [class]="'size-3.5 transition-transform duration-200 ' + (open ? 'rotate-180' : '')"></svg>
                </span>
              </button>
            }
            @if (open) {
              <ul class="m-0 grid list-none gap-0.5 p-0 pb-1">
                @for (t of g.items; track t.id) {
                  <li><bva-sidebar-item [id]="t.id" [label]="t.label" [on]="t.id === active()" [compact]="true" (selected)="choose(t.id)" /></li>
                }
              </ul>
            }
          </li>
        }
        @if (logoutLabel()) {
          <li class="mt-1 border-t border-edge pt-1">
            <button type="button" (click)="logout.emit()" class="flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-md px-3 text-left text-sm font-semibold text-dim hover:bg-subtle hover:text-fg"><svg lucideLogOut aria-hidden="true" class="size-4"></svg>{{ logoutLabel() }}</button>
          </li>
        }
      </ul>
    </nav>
  `,
})
export class AdminSidebar {
  readonly tabs = input.required<readonly SidebarTab[]>()
  readonly active = input.required<string>()
  readonly label = input.required<string>()
  readonly selected = output<string>()
  /** Texto de «Cerrar sesión»; vacío = sin botón (p. ej. la demostración sin servidor). */
  readonly logoutLabel = input('')
  readonly logout = output<void>()
  protected readonly text = text
  protected readonly heading = HEADING
  protected readonly panelId = useUid('secciones')
  protected readonly groups = computed(() => groupTabs(this.tabs()))
  protected readonly current = computed(() => this.tabs().find((t) => t.id === this.active()))
  protected readonly currentIcon = computed(() => PANEL_ICONS[this.current()?.id ?? ''])
  protected readonly menu = useSidebarMenu(() => this.current()?.group)
  constructor() {
    // La barra del menú solo aparece al pasar el cursor; la sección activa siempre queda a la vista.
    useActiveInView(() => this.active())
  }
  protected hasItem(items: readonly SidebarTab[]) {
    return items.some((t) => t.id === this.active())
  }
  protected choose(id: string) {
    this.menu.closeMenu()
    this.selected.emit(id)
  }
}
