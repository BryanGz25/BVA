import { ChangeDetectionStrategy, Component } from '@angular/core'
import { story } from '../../content/es'

const { visual } = story

/**
 * Ilustraciones del recorrido, hechas con Tailwind (sin imágenes). Cada una se «arma» cuando su
 * capítulo se activa: el contenedor lleva data-active y las piezas aparecen con un retraso.
 */
const PIECE =
  'opacity-0 translate-y-3 transition-[opacity,transform] duration-520 ease-brand group-data-[active=true]:translate-y-0 group-data-[active=true]:opacity-100 motion-reduce:transition-none'

@Component({
  selector: 'bva-bva-visual',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid h-full grid-cols-2 grid-rows-2 gap-3 p-6 max-[960px]:gap-2 max-[960px]:p-3' },
  template: `
    @for (name of visual.services; track name; let i = $index) {
      <div [class]="piece + ' flex min-h-0 flex-col justify-between gap-2 rounded-lg border border-line bg-white p-4 shadow-sm max-[960px]:p-3'" [style.transition-delay.ms]="i * 90">
        <span aria-hidden="true" [class]="'size-9 shrink-0 rounded-md max-[960px]:size-6 ' + tones[i]"></span>
        <span class="font-display text-[0.95rem] leading-tight font-bold max-[960px]:text-[0.8rem]">{{ name }}</span>
      </div>
    }
  `,
})
export class BvaVisual {
  protected readonly visual = visual
  protected readonly piece = PIECE
  protected readonly tones = ['bg-blue', 'bg-success', 'bg-[#7c3aed]', 'bg-ink']
}

@Component({
  selector: 'bva-blank-visual',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex h-full flex-col overflow-hidden' },
  template: `
    <div [class]="piece + ' flex items-center justify-between border-b border-line bg-white px-4 py-3'">
      <span class="flex items-center gap-2 font-display text-[0.85rem] font-bold">
        <span aria-hidden="true" class="size-6 rounded-full bg-blue"></span>
        {{ visual.blankBrand }}
      </span>
      <span aria-hidden="true" class="h-2 w-16 rounded-full bg-line"></span>
    </div>
    <div [class]="piece + ' flex flex-col gap-2 bg-[linear-gradient(135deg,var(--color-blue),#1e2a78)] px-5 py-7 text-white'" style="transition-delay: 120ms">
      <span class="font-display text-[1.1rem] leading-tight font-bold">{{ visual.blankHeadline }}</span>
      <span aria-hidden="true" class="h-2 w-3/4 rounded-full bg-white/40"></span>
      <span class="mt-2 w-fit rounded-md bg-white px-3 py-1.5 text-[0.75rem] font-semibold text-ink">{{ visual.blankCta }}</span>
    </div>
    <div class="grid flex-1 grid-cols-3 gap-2 bg-white p-4">
      @for (item of visual.blankItems; track item; let i = $index) {
        <div [class]="piece + ' flex flex-col gap-1.5 rounded-md border border-line p-2'" [style.transition-delay.ms]="240 + i * 90">
          <span aria-hidden="true" class="aspect-4/3 rounded-sm bg-mist"></span>
          <span class="text-[0.72rem] font-semibold">{{ item }}</span>
        </div>
      }
    </div>
  `,
})
export class BlankVisual {
  protected readonly visual = visual
  protected readonly piece = PIECE
}

@Component({
  selector: 'bva-modular-visual',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid h-full grid-cols-[38%_minmax(0,1fr)]' },
  template: `
    <div class="flex flex-col gap-1.5 bg-ink p-3 text-white">
      <span class="mb-2 text-[0.7rem] font-semibold tracking-widest text-muted-on-dark uppercase">{{ visual.panelTitle }}</span>
      @for (name of visual.panelModules; track name; let i = $index) {
        <span [class]="piece + ' flex items-center justify-between rounded-md bg-white/5 px-2 py-1.5 text-[0.72rem]'" [style.transition-delay.ms]="i * 110">
          {{ name }}
          <span aria-hidden="true" class="relative h-3.5 w-6 rounded-full bg-blue">
            <span class="absolute top-0.5 right-0.5 size-2.5 rounded-full bg-white"></span>
          </span>
        </span>
      }
    </div>
    <div class="flex flex-col gap-3 bg-mist p-4">
      <div [class]="piece + ' rounded-md bg-white p-3 shadow-sm'" style="transition-delay: 300ms">
        <span class="text-[0.7rem] text-muted">{{ visual.panelStat }}</span>
        <p class="font-display text-[1.6rem] leading-none font-extrabold">12</p>
      </div>
      <div [class]="piece + ' flex flex-1 items-end gap-1.5 rounded-md bg-white p-3 shadow-sm'" style="transition-delay: 400ms" aria-hidden="true">
        @for (h of bars; track $index) {
          <span class="flex-1 rounded-t-sm bg-blue/80" [style.height.%]="h"></span>
        }
      </div>
    </div>
  `,
})
export class ModularVisual {
  protected readonly visual = visual
  protected readonly piece = PIECE
  protected readonly bars = [40, 65, 50, 85, 70, 95]
}

@Component({
  selector: 'bva-idea-visual',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex h-full flex-col justify-center gap-6 bg-[radial-gradient(circle_at_50%_0%,rgba(47,91,255,0.12),transparent_60%)] p-4 sm:p-6' },
  template: `
    <div class="flex items-center justify-between gap-1 sm:gap-2">
      @for (node of visual.ideaNodes; track node; let i = $index; let last = $last) {
        <span
          [class]="piece + ' rounded-lg border-2 px-2 py-2 text-center sm:px-3 text-[0.8rem] font-bold ' + (i === 2 ? 'border-blue bg-blue text-white' : 'border-dashed border-blue/50 bg-white')"
          [style.transition-delay.ms]="i * 160"
        >{{ node }}</span>
        @if (!last) {
          <span aria-hidden="true" [class]="piece + ' h-0.5 flex-1 bg-blue/40'" [style.transition-delay.ms]="i * 160 + 80"></span>
        }
      }
    </div>
    <div class="flex flex-wrap justify-center gap-2">
      @for (kind of visual.ideaKinds; track kind; let i = $index) {
        <span [class]="piece + ' rounded-full border border-line bg-white px-3 py-1 text-[0.75rem] font-semibold'" [style.transition-delay.ms]="480 + i * 80">{{ kind }}</span>
      }
    </div>
  `,
})
export class IdeaVisual {
  protected readonly visual = visual
  protected readonly piece = PIECE
}
