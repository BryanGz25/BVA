import { ChangeDetectionStrategy, Component, ElementRef, viewChildren } from '@angular/core'
import { Button } from '../ui/button'
import { SectionHeading } from '../ui/section-heading'
import { StoryStage } from './story-stage'
import { useStory } from '../../hooks/useStory'
import { PATHS } from '../../routing/paths'
import { story } from '../../content/es'

const { chapters } = story
export const STORY_ID = 'como-funciona'
export const CHOICES_ID = 'caminos'

/**
 * «Cómo funciona»: recorrido por capítulos con efecto scroll. A la izquierda el texto, a la
 * derecha una ilustración fija que cambia con el capítulo del centro de la pantalla. Cada capítulo
 * tiene «Continuar» y, si aplica, un enlace para probarlo. Termina en los tres caminos.
 * En celular cada capítulo lleva su ilustración arriba del texto.
 */
@Component({
  selector: 'bva-services-story',
  imports: [Button, SectionHeading, StoryStage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <section [id]="storyId" class="scroll-mt-header bg-white py-28 max-[860px]:py-20" aria-labelledby="historia-title">
      <div class="page-container flex flex-col gap-12">
        <bva-section-heading id="historia-title" [eyebrow]="text.eyebrow" [title]="text.title" [lead]="text.lead" />
        <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-14 max-[960px]:grid-cols-1">
          <ol class="m-0 flex list-none flex-col p-0">
            @for (chapter of chapters; track chapter.id; let i = $index; let last = $last) {
              @let on = i === state.active();
              <li
                #chapterItem
                [attr.aria-current]="on ? 'step' : null"
                [class]="'flex min-h-[78svh] flex-col justify-center gap-4 border-l-2 py-10 pl-8 transition-[border-color,opacity] duration-420 ease-brand max-[960px]:min-h-0 max-[960px]:pl-5 ' + (on ? 'border-blue opacity-100' : 'border-line opacity-45 max-[960px]:opacity-100')"
              >
                <div class="hidden max-[960px]:block">
                  <bva-story-stage [chapters]="[chapter]" [active]="0" className="h-75" />
                </div>
                <span class="text-[0.75rem] font-semibold tracking-[0.14em] text-blue-strong uppercase">
                  {{ chapter.eyebrow }} · {{ text.progress(i + 1, chapters.length) }}
                </span>
                <h3 class="text-[clamp(1.5rem,3vw,2.1rem)] leading-tight">{{ chapter.title }}</h3>
                <p class="text-[1.05rem] text-muted">{{ chapter.text }}</p>
                <ul class="m-0 flex list-none flex-col gap-2 p-0">
                  @for (point of chapter.points; track point) {
                    <li class="flex gap-2.5 text-[0.95rem]"><span aria-hidden="true" class="font-bold text-blue">✓</span>{{ point }}</li>
                  }
                </ul>
                <div class="flex flex-wrap gap-3 pt-2">
                  <bva-button (click)="state.goTo(i + 1)">{{ last ? text.toChoices : text.next }} ↓</bva-button>
                  @if (chapter.try; as t) {
                    <bva-button [to]="paths[t.path]" variant="secondary">{{ t.label }}</bva-button>
                  }
                </div>
              </li>
            }
          </ol>
          <div class="sticky top-[calc(var(--spacing-header)+2rem)] flex h-[min(560px,calc(100svh-var(--spacing-header)-4rem))] flex-col gap-4 self-start max-[960px]:hidden">
            <bva-story-stage [chapters]="chapters" [active]="state.active()" className="flex-1" />
            <nav [attr.aria-label]="text.navLabel" class="flex justify-center gap-2">
              @for (chapter of chapters; track chapter.id; let i = $index) {
                <button
                  type="button"
                  (click)="state.goTo(i)"
                  [attr.aria-label]="chapter.eyebrow"
                  [attr.aria-current]="i === state.active() ? 'step' : null"
                  [class]="'h-2 cursor-pointer rounded-full transition-[width,background-color] duration-320 ease-brand ' + (i === state.active() ? 'w-8 bg-blue' : 'w-2 bg-line hover:bg-muted')"
                ></button>
              }
            </nav>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class ServicesStory {
  protected readonly text = story
  protected readonly chapters = chapters
  protected readonly paths = PATHS
  protected readonly storyId = STORY_ID
  private readonly items = viewChildren<ElementRef<HTMLElement>>('chapterItem')
  protected readonly state = useStory(chapters.length, CHOICES_ID, () => this.items().map((i) => i.nativeElement))
}
