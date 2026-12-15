import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { layout } from '../../content/es'

export type SkeletonShape = 'cards' | 'split' | 'list' | 'banner' | 'form' | 'footer'
export type SkeletonTone = 'white' | 'mist' | 'dark'

const TONE: Record<SkeletonTone, string> = {
  white: 'bg-white',
  mist: 'bg-mist',
  dark: 'bg-ink',
}

/**
 * Esqueleto de una sección mientras su código llega (bloques `@defer`): conserva el fondo, el alto
 * y la forma del componente real (tarjetas, texto con imagen, lista, llamado, formulario o pie)
 * para que la página no salte. `anchor` mantiene el id de la sección, así los enlaces con ancla
 * siguen llevando a su lugar aunque el contenido aún no esté.
 */
@Component({
  selector: 'bva-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div
      role="status"
      aria-busy="true"
      [attr.id]="anchor() || null"
      [attr.aria-label]="text.loadingSection"
      [class]="toneClass()"
      [style.min-height]="minHeight()"
    >
      <span class="sr-only">{{ text.loadingSection }}</span>
      <div aria-hidden="true" class="page-container flex flex-col gap-4">
        @switch (shape()) {
          @case ('banner') {
            <div class="flex flex-col items-center gap-4 py-8">
              <div [class]="bone() + ' h-10 w-[min(70%,560px)]'"></div>
              <div [class]="bone() + ' h-5 w-[min(50%,420px)]'"></div>
              <div class="mt-4 flex gap-3">
                <div [class]="bone() + ' h-12 w-40 rounded-full'"></div>
                <div [class]="bone() + ' h-12 w-40 rounded-full'"></div>
              </div>
            </div>
          }
          @case ('footer') {
            <div class="grid grid-cols-4 gap-8 max-[860px]:grid-cols-2">
              @for (i of four; track i) {
                <div class="flex flex-col gap-3">
                  <div [class]="bone() + ' h-4 w-24'"></div>
                  <div [class]="bone() + ' h-3 w-32'"></div>
                  <div [class]="bone() + ' h-3 w-28'"></div>
                  <div [class]="bone() + ' h-3 w-20'"></div>
                </div>
              }
            </div>
          }
          @default {
            <div [class]="bone() + ' h-3.5 w-28'"></div>
            <div [class]="bone() + ' h-10 w-[min(65%,560px)]'"></div>
            <div [class]="bone() + ' h-5 w-[min(48%,440px)]'"></div>
            @switch (shape()) {
              @case ('split') {
                <div class="mt-6 grid grid-cols-2 gap-10 max-[860px]:grid-cols-1">
                  <div class="flex flex-col gap-3">
                    @for (i of four; track i) {
                      <div [class]="bone() + ' h-14'"></div>
                    }
                  </div>
                  <div [class]="bone() + ' h-72 rounded-lg'"></div>
                </div>
              }
              @case ('list') {
                <div class="mt-6 flex max-w-200 flex-col gap-3">
                  @for (i of five; track i) {
                    <div [class]="bone() + ' h-14'"></div>
                  }
                </div>
              }
              @case ('form') {
                <div class="mt-6 grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-10 max-[860px]:grid-cols-1">
                  <div class="flex flex-col gap-4">
                    @for (i of four; track i) {
                      <div [class]="bone() + ' h-12'"></div>
                    }
                    <div [class]="bone() + ' h-32'"></div>
                    <div [class]="bone() + ' h-12 w-44 rounded-full'"></div>
                  </div>
                  <div [class]="bone() + ' h-64 rounded-lg'"></div>
                </div>
              }
              @default {
                <div class="mt-6 grid grid-cols-3 gap-grid max-[1100px]:grid-cols-2 max-sm:grid-cols-1">
                  @for (i of three; track i) {
                    <div [class]="bone() + ' h-44 rounded-lg'"></div>
                  }
                </div>
              }
            }
          }
        }
      </div>
    </div>
  `,
})
export class Skeleton {
  readonly shape = input<SkeletonShape>('cards')
  readonly tone = input<SkeletonTone>('white')
  readonly anchor = input('')
  /** Alto reservado (p. ej. '100vh' en recorridos con efecto scroll). */
  readonly minHeight = input<string | null>(null)
  protected readonly text = layout
  protected readonly three = [0, 1, 2]
  protected readonly four = [0, 1, 2, 3]
  protected readonly five = [0, 1, 2, 3, 4]
  protected readonly toneClass = computed(
    () => `block scroll-mt-header py-24 max-[860px]:py-16 ${TONE[this.tone()]}${this.tone() === 'dark' ? ' border-t border-line-dark' : ''}`,
  )
  protected readonly bone = computed(() => (this.tone() === 'dark' ? 'skeleton-dark' : 'skeleton'))
}
