import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { BrowserWindow } from '../ui/browser-window'
import { JourneySteps } from '../ui/journey-steps'
import { BlankVisual, BvaVisual, IdeaVisual, ModularVisual } from './story-visuals'
import type { StoryChapter } from '../../content/es'

const URLS: Record<StoryChapter['id'], string> = {
  bva: 'bva.cr',
  blanca: 'su-negocio.bva.cr',
  modular: 'panel.bva.cr/su-negocio',
  medida: 'bva.cr/a-la-medida',
  acompanamiento: 'bva.cr/seguimiento',
}

/**
 * Marco de navegador con la ilustración de cada capítulo. Todas están apiladas y la activa
 * aparece con un fundido; sus piezas se arman en orden (ver story-visuals).
 */
@Component({
  selector: 'bva-story-stage',
  imports: [BrowserWindow, JourneySteps, BvaVisual, BlankVisual, ModularVisual, IdeaVisual],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-browser-window [url]="url()" [live]="true" [label]="current().title" [className]="'w-full ' + className()">
      <div class="relative h-full min-h-75">
        @for (chapter of chapters(); track chapter.id; let i = $index) {
          <div
            [attr.data-active]="i === active()"
            [attr.aria-hidden]="i !== active()"
            class="group absolute inset-0 opacity-0 transition-opacity duration-420 ease-brand data-[active=true]:opacity-100 motion-reduce:transition-none"
          >
            @switch (chapter.id) {
              @case ('bva') { <bva-bva-visual /> }
              @case ('blanca') { <bva-blank-visual /> }
              @case ('modular') { <bva-modular-visual /> }
              @case ('medida') { <bva-idea-visual /> }
              @default {
                <div class="h-full overflow-hidden p-5"><bva-journey-steps [compact]="true" [withHeading]="false" [current]="2" /></div>
              }
            }
          </div>
        }
      </div>
    </bva-browser-window>
  `,
})
export class StoryStage {
  readonly chapters = input.required<readonly StoryChapter[]>()
  /** Capítulo visible. En celular se pasa uno solo y siempre está activo. */
  readonly active = input(0)
  readonly className = input('')
  protected readonly current = computed(() => this.chapters()[this.active()] ?? this.chapters()[0]!)
  protected readonly url = computed(() => URLS[this.current().id])
}
