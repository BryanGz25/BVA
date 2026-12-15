import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { Button } from '../ui/button'
import { SectionHeading } from '../ui/section-heading'
import { PATHS } from '../../routing/paths'
import { formatColones, startingPrice } from '../../utils/pricing'
import { paths, planCompare, type PathCard } from '../../content/es'

const LINKS: Record<PathCard['id'], string> = {
  blanca: PATHS.blankPreview,
  modular: PATHS.modularPlan,
  medida: PATHS.customIdea,
}

/** Los tres caminos para empezar: página blanca, página modular o una solución a la medida. */
@Component({
  selector: 'bva-path-chooser',
  imports: [Button, SectionHeading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section [attr.id]="id()" class="scroll-mt-header bg-mist py-24 max-[860px]:py-16" aria-labelledby="caminos-title">
      <div class="page-container flex flex-col gap-10">
        <bva-section-heading id="caminos-title" [eyebrow]="text.eyebrow" [title]="text.title" [lead]="text.lead" />
        <ul class="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[960px]:grid-cols-1">
          @for (item of text.items; track item.id) {
            @let featured = item.id === 'modular';
            <li
              [class]="'relative flex flex-col gap-4 rounded-lg border bg-white p-7 transition-[transform,box-shadow] duration-220 ease-brand hover:-translate-y-1 hover:shadow-[0_24px_60px_-30px_rgba(10,10,11,0.35)] ' + (featured ? 'border-blue shadow-[0_0_0_3px_rgba(47,91,255,0.15)]' : 'border-line')"
            >
              <div class="flex items-start justify-between gap-3">
                @switch (item.id) {
                  @case ('blanca') {
                    <span aria-hidden="true" class="flex h-16 w-24 flex-col overflow-hidden rounded-md border border-line bg-white">
                      <span class="h-3 border-b border-line"></span>
                      <span class="h-6 bg-blue"></span>
                      <span class="flex flex-1 gap-1 p-1"><span class="flex-1 rounded-sm bg-mist"></span><span class="flex-1 rounded-sm bg-mist"></span><span class="flex-1 rounded-sm bg-mist"></span></span>
                    </span>
                  }
                  @case ('modular') {
                    <span aria-hidden="true" class="grid h-16 w-24 grid-cols-[35%_minmax(0,1fr)] overflow-hidden rounded-md border border-line">
                      <span class="flex flex-col gap-1 bg-ink p-1"><span class="h-1.5 rounded-sm bg-blue"></span><span class="h-1.5 rounded-sm bg-white/20"></span><span class="h-1.5 rounded-sm bg-white/20"></span></span>
                      <span class="flex items-end gap-0.5 bg-mist p-1.5"><span class="h-1/2 flex-1 bg-blue/70"></span><span class="h-3/4 flex-1 bg-blue/70"></span><span class="h-full flex-1 bg-blue"></span></span>
                    </span>
                  }
                  @default {
                    <span aria-hidden="true" class="flex h-16 w-24 items-center justify-center gap-1 rounded-md border-2 border-dashed border-blue/50 bg-[rgba(47,91,255,0.05)]">
                      <span class="size-3 rounded-full border-2 border-blue"></span>
                      <span class="h-0.5 w-3 bg-blue/50"></span>
                      <span class="size-3 rounded-sm border-2 border-blue"></span>
                      <span class="h-0.5 w-3 bg-blue/50"></span>
                      <span class="size-3 rounded-full bg-blue"></span>
                    </span>
                  }
                }
                <span [class]="'rounded-full px-3 py-1 text-[0.72rem] font-semibold ' + (featured ? 'bg-blue text-white' : 'bg-mist text-ink')">{{ item.tag }}</span>
              </div>
              <h3 class="text-[1.45rem]">{{ item.title }}</h3>
              <p class="text-muted">{{ item.text }}</p>
              <p class="text-[0.9rem]"><span class="font-semibold">{{ text.bestFor }}</span> {{ item.bestFor }}</p>
              <div class="mt-auto flex flex-col gap-1">
                @if (item.id !== 'medida') {
                  <p class="font-display text-[1.25rem] font-bold">{{ compare.from(from(item.id)) }}</p>
                }
                <p class="text-[0.85rem] font-semibold text-blue-strong">{{ item.price }}</p>
              </div>
              <bva-button [to]="links[item.id]" [variant]="featured ? 'primary' : 'secondary'" className="w-full">{{ item.cta }} →</bva-button>
            </li>
          }
        </ul>
        <div class="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-[linear-gradient(120deg,var(--color-ink),#1e2a78)] p-6 text-white">
          <div class="flex max-w-170 items-start gap-4">
            <span aria-hidden="true" class="grid size-11 shrink-0 place-items-center rounded-md bg-[linear-gradient(135deg,var(--color-blue),#7c3aed)] font-bold">IA</span>
            <div class="flex flex-col gap-1">
              <p class="font-display text-[1.15rem] font-bold">{{ text.agentsBand.title }}</p>
              <p class="text-[0.9rem] text-muted-on-dark">{{ text.agentsBand.text }}</p>
            </div>
          </div>
          <bva-button [to]="agents" variant="secondary" [onDark]="true">{{ text.agentsBand.cta }} →</bva-button>
        </div>
      </div>
    </section>
  `,
})
export class PathChooser {
  readonly id = input<string>()
  protected readonly text = paths
  protected readonly compare = planCompare
  protected readonly links = LINKS
  protected readonly agents = PATHS.agents
  protected from(id: 'blanca' | 'modular') {
    return formatColones(startingPrice(id))
  }
}
