import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { customIdea } from '../../content/es'
import { ideaBrief, type IdeaState } from '../../utils/customIdea'

/** Líneas del resumen de la idea; lo que falta aparece como «Pendiente». */
@Component({
  selector: 'bva-idea-brief-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <dl class="m-0 flex flex-col gap-3">
      @for (line of lines(); track line.label) {
        <div class="flex flex-col gap-0.5">
          <dt class="text-[0.72rem] font-semibold tracking-[0.12em] text-muted uppercase">{{ line.label }}</dt>
          <dd [class]="'m-0 text-[0.925rem] leading-snug wrap-break-word ' + (line.value ? 'text-ink' : 'text-muted italic')">{{ line.value ?? pending }}</dd>
        </div>
      }
    </dl>
  `,
})
export class IdeaBriefList {
  readonly state = input.required<IdeaState>()
  protected readonly pending = customIdea.brief.pending
  protected readonly lines = computed(() => ideaBrief(this.state()))
}
