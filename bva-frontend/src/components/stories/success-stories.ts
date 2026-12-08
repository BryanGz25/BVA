import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { SectionHeading } from '../ui/section-heading'
import { SUCCESS_STORIES, type SuccessStory } from '../../config/successStories'
import { stories as text } from '../../content/es'

/** Casos de éxito reales (config/successStories.ts). Sin casos no se muestra nada. */
@Component({
  selector: 'bva-success-stories',
  imports: [SectionHeading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (items().length) {
      <section class="bg-mist py-24 max-[860px]:py-16" aria-labelledby="casos-title">
        <div class="page-container flex flex-col gap-10">
          <bva-section-heading id="casos-title" [eyebrow]="text.eyebrow" [title]="text.title" />
          <ul class="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[960px]:grid-cols-1">
            @for (story of items(); track story.business) {
              <li class="flex flex-col gap-3 rounded-lg border border-line bg-white p-6">
                <h3 class="text-[1.2rem]">{{ story.business }}</h3>
                <p class="text-muted">{{ story.summary }}</p>
                <p class="font-semibold">{{ text.result }}: {{ story.result }}</p>
                @if (story.quote; as quote) {
                  <blockquote class="m-0 border-l-4 border-blue pl-4 text-[0.95rem]">
                    <p>«{{ quote.text }}»</p>
                    <footer class="mt-1 text-[0.85rem] text-muted">{{ quote.author }}</footer>
                  </blockquote>
                }
                @if (story.reviewUrl) {
                  <a [href]="story.reviewUrl" target="_blank" rel="noopener noreferrer" class="mt-auto font-semibold text-blue-strong">{{ text.review }} ↗</a>
                }
              </li>
            }
          </ul>
        </div>
      </section>
    }
  `,
})
export class SuccessStories {
  readonly items = input<readonly SuccessStory[]>(SUCCESS_STORIES)
  protected readonly text = text
}
