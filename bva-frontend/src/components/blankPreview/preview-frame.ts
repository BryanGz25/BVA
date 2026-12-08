import { ChangeDetectionStrategy, Component, computed, input, output, viewChild } from '@angular/core'
import { PreviewSite } from '../clientSite/preview-site'
import { BrowserWindow } from '../ui/browser-window'
import { usePreviewFocus } from '../../hooks/usePreviewFocus'
import { siteFromDraft } from '../../utils/siteModel'
import { blankPreview } from '../../content/es'
import {
  STEP_ZONE,
  siteAddress,
  type Device,
  type Draft,
  type PreviewZoneId,
  type PublishState,
  type StepId,
} from '../../utils/blankPreview'

const { frame, steps, publish: publishText } = blankPreview

/**
 * Marco de navegador con la página de ejemplo. Cambia entre computadora y celular,
 * se desplaza solo hasta la zona del paso actual y muestra la publicación simulada.
 * El contenido proyectado `[actions]` es el botón para ampliar o reducir la vista en celular.
 */
@Component({
  selector: 'bva-preview-frame',
  imports: [PreviewSite, BrowserWindow],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex h-full min-h-0 flex-col gap-3' },
  template: `
    <div role="group" [attr.aria-label]="text.deviceGroup" class="flex justify-center gap-1 self-center rounded-full bg-white p-1 shadow-sm max-[1023px]:hidden">
      @for (d of devices; track d) {
        <button
          type="button"
          [attr.aria-pressed]="device() === d"
          (click)="deviceChange.emit(d)"
          [class]="'min-h-9 cursor-pointer rounded-full px-4 text-[0.8rem] font-semibold transition-colors duration-160 ' + (device() === d ? 'bg-ink text-white' : 'text-muted hover:text-ink')"
        >{{ text.devices[d] }}</button>
      }
    </div>
    <bva-browser-window
      #win
      [url]="address()"
      [live]="live()"
      [label]="text.label(draft().name || '—')"
      [className]="'transition-[width] duration-520 ease-brand max-[1023px]:w-full ' + width()"
    >
      <bva-preview-site [site]="site()" [logoUrl]="logoUrl()" [coverUrl]="coverUrl()" [zone]="zone()" [stepLabel]="label()" [onEditZone]="onEditZone()" />
      <div overlay class="contents">
        @if (publish() === 'publishing') {
          <div class="absolute inset-0 z-30 grid animate-[fade-in_200ms_ease-out_both] place-items-center bg-[rgba(255,255,255,0.86)] backdrop-blur-[2px]">
            <div class="flex flex-col items-center gap-4 px-6 text-center">
              <span aria-hidden="true" class="size-10 animate-spin-slow rounded-full border-[3px] border-line border-t-blue"></span>
              <span class="font-semibold text-ink">{{ publishText.stages[stage()] }}</span>
            </div>
          </div>
        }
        @if (live()) {
          <span class="pointer-events-none absolute top-14 right-4 z-30 animate-[rise_520ms_var(--ease-brand)_both] rounded-full bg-success px-3 py-1 text-[0.75rem] font-bold text-white shadow-md">✓ {{ publishText.doneTitle }}</span>
        }
      </div>
      <div actions class="contents"><ng-content /></div>
    </bva-browser-window>
  `,
})
export class PreviewFrame {
  readonly draft = input.required<Draft>()
  readonly logoUrl = input<string | null>(null)
  readonly coverUrl = input<string | null>(null)
  readonly stepId = input.required<StepId>()
  readonly device = input.required<Device>()
  readonly publish = input.required<PublishState>()
  readonly stage = input.required<number>()
  readonly onEditZone = input.required<(zone: PreviewZoneId) => void>()
  readonly deviceChange = output<Device>()

  private readonly win = viewChild.required(BrowserWindow)
  protected readonly text = frame
  protected readonly publishText = publishText
  protected readonly devices: Device[] = ['desktop', 'mobile']
  protected readonly zone = computed(() => STEP_ZONE[this.stepId()])
  protected readonly label = computed(() => steps.find((s) => s.id === this.stepId())?.short ?? '')
  protected readonly live = computed(() => this.publish() === 'done')
  protected readonly width = computed(() => (this.device() === 'mobile' ? 'w-[min(390px,100%)]' : 'w-full'))
  protected readonly address = computed(() => siteAddress(this.draft().name, this.draft().plan))
  protected readonly site = computed(() => siteFromDraft(this.draft()))

  constructor() {
    usePreviewFocus(() => this.win().scrollElement(), () => this.zone(), { trigger: () => this.device() })
  }
}
