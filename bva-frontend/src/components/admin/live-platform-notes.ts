import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { BTN_LINE, BTN_MAIN, INPUT, Feedback, Pager, formatMoment } from './live-ui'
import { usePlatformNotes } from '../../hooks/usePlatformNotes'
import { adminLive } from '../../content/es'

@Component({
  selector: 'bva-live-platform-notes',
  imports: [AdminCard, PanelState, Feedback, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      @if (!tenantId()) {
        <label class="mb-4 grid gap-1 text-sm text-fg">
          {{ text.filter }}
          <select [class]="input" (change)="a.filter($any($event.target).value)">
            <option value="" [selected]="a.tenantId() === ''">{{ text.allCompanies }}</option>
            @for (t of a.tenants(); track t.id) {
              <option [value]="'' + t.id" [selected]="a.tenantId() === '' + t.id">{{ t.name }}</option>
            }
          </select>
        </label>
      }
      <form class="mb-6 grid gap-3" (submit)="save($event)">
        @if (!tenantId()) {
          <label class="grid gap-1 text-sm text-fg">
            {{ text.company }}
            <select [class]="input" required [disabled]="!!a.editing() || a.action.busy()" (change)="a.setCompany($any($event.target).value)">
              <option value="" [selected]="a.company() === ''">{{ text.choose }}</option>
              @for (t of a.tenants(); track t.id) {
                <option [value]="'' + t.id" [selected]="a.company() === '' + t.id">{{ t.name }}</option>
              }
            </select>
          </label>
        }
        <label class="grid gap-1 text-sm text-fg">
          {{ text.body }}
          <textarea [class]="input" required maxlength="2000" [value]="a.body()" [disabled]="a.action.busy()" (input)="a.setBody($any($event.target).value)"></textarea>
        </label>
        <div class="flex gap-2">
          <button type="submit" [class]="main" [disabled]="a.action.busy()">{{ a.editing() ? text.save : text.create }}</button>
          @if (a.editing()) {
            <button type="button" [class]="line" [disabled]="a.action.busy()" (click)="a.cancel()">{{ text.cancel }}</button>
          }
        </div>
        <bva-feedback [state]="a.action.state()" />
      </form>
      <bva-panel-state [loading]="a.loading()" [error]="a.error()" [empty]="!a.data()?.items?.length" [emptyText]="text.empty" (retry)="a.reload()" />
      @if (!a.loading() && !a.error()) {
        @for (note of a.data()?.items ?? []; track note.id) {
          <article class="mb-3 grid gap-2 rounded-md border border-edge bg-surface p-4 text-fg">
            <p class="text-sm text-dim">{{ note.tenant ?? text.unknown }} · {{ note.author ?? text.unknown }} · {{ moment(note.updatedAt) }}</p>
            <p class="whitespace-pre-wrap wrap-break-word">{{ note.body }}</p>
            <button type="button" [class]="line + ' justify-self-start'" [disabled]="a.action.busy()" (click)="a.edit(note)">{{ text.edit }}</button>
          </article>
        }
      }
      <bva-pager [page]="a.page()" [pages]="a.data()?.pages ?? 1" (changed)="a.setPage($event)" />
    </bva-admin-card>
  `,
})
export class LivePlatformNotes {
  readonly tenantId = input<string>()
  protected readonly text = adminLive.notes
  protected readonly input = INPUT
  protected readonly main = BTN_MAIN
  protected readonly line = BTN_LINE
  protected readonly moment = formatMoment
  protected readonly a = usePlatformNotes(() => this.tenantId())

  protected save(event: Event) {
    event.preventDefault()
    void this.a.save()
  }
}
