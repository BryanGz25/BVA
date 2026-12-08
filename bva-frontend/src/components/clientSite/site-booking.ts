import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { clientSite } from '../../content/es'
import type { Draft } from '../../utils/blankPreview'
import type { SiteDemo } from '../../hooks/useSiteDemo'
import type { SiteStyle } from './siteStyles'

const CHIP = 'min-h-9 cursor-pointer rounded-full border px-3 text-[0.8rem] font-semibold transition-colors'
const chip = (on: boolean) =>
  `${CHIP} ${on ? 'border-(--pv-accent) bg-(--pv-accent) text-(--pv-on-accent)' : 'border-line bg-white text-ink hover:border-ink'}`

type Key = 'service' | 'day' | 'time'

/** Módulo de citas: elegir servicio, día y hora, y reservar. */
@Component({
  selector: 'bva-site-booking',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"flex flex-col gap-5 " + style().alt + " " + style().section' },
  template: `
    <div class="flex flex-col gap-2">
      <p [class]="style().title">{{ text.title }}</p>
      <p class="text-[0.9rem] text-muted">{{ text.lead }}</p>
    </div>
    <div [class]="'flex flex-col gap-4 bg-white p-5 ' + style().card">
      @for (group of groups(); track group.key) {
        <div role="group" [attr.aria-label]="group.label" class="flex flex-col gap-2">
          <span class="text-[0.75rem] font-bold tracking-widest text-muted uppercase">{{ group.label }}</span>
          <div class="flex flex-wrap gap-2">
            @for (o of group.options; track o; let i = $index) {
              <button type="button" [attr.aria-pressed]="demo().booking()[group.key] === i" (click)="demo().pick(group.key, i)" [class]="chip(demo().booking()[group.key] === i)">{{ o }}</button>
            }
          </div>
        </div>
      }
      @if (demo().booking().done) {
        <p role="status" class="animate-[rise_320ms_var(--ease-brand)_both] rounded-md bg-[rgba(15,118,110,0.08)] p-3 text-[0.9rem] font-semibold text-success">{{ doneText() }}</p>
      } @else {
        <button type="button" (click)="demo().confirmBooking()" [class]="'min-h-11 cursor-pointer self-start px-5 text-[0.9rem] font-semibold ' + style().button">{{ text.confirm }}</button>
      }
    </div>
  `,
})
export class SiteBooking {
  readonly style = input.required<SiteStyle>()
  readonly demo = input.required<SiteDemo>()
  readonly draft = input.required<Draft>()
  protected readonly text = clientSite.booking
  protected readonly chip = chip
  private readonly services = computed(() => this.draft().items.map((i) => i.name).filter(Boolean))
  protected readonly groups = computed<{ label: string; options: readonly string[]; key: Key }[]>(() => [
    { label: this.text.service, options: this.services(), key: 'service' },
    { label: this.text.day, options: this.text.days, key: 'day' },
    { label: this.text.time, options: this.text.times, key: 'time' },
  ])
  protected readonly doneText = computed(() => {
    const b = this.demo().booking()
    return this.text.done(this.services()[b.service] ?? '', this.text.days[b.day]!, this.text.times[b.time]!)
  })
}
