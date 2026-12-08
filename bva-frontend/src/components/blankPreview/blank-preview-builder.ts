import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { GuidePanel } from './guide-panel'
import { PreviewFrame } from './preview-frame'
import { PreviewSizeToggle } from '../ui/preview-size-toggle'
import { useBlankPreview } from '../../hooks/useBlankPreview'
import { useLocalImage } from '../../hooks/useLocalImage'
import { usePreviewSize } from '../../hooks/useWizardUi'
import { ZONE_STEP, fontFamily, previewTheme, type PreviewZoneId } from '../../utils/blankPreview'

/**
 * Editor guiado de la página blanca: a la izquierda el asistente paso a paso, a la derecha
 * la página de ejemplo en vivo, donde cada parte se puede tocar para editarla. En celular la
 * vista previa va arriba, fija, y se puede ampliar o reducir.
 */
@Component({
  selector: 'bva-blank-preview-builder',
  imports: [GuidePanel, PreviewFrame, PreviewSizeToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'grid grid-cols-[minmax(340px,420px)_minmax(0,1fr)] items-start gap-8 max-[1023px]:flex max-[1023px]:flex-col max-[1023px]:gap-5',
    '[style.--pv-accent]': 'theme().accent',
    '[style.--pv-on-accent]': 'theme().onAccent',
    '[style.--pv-font]': 'font()',
  },
  template: `
    <div class="max-[1023px]:order-2 max-[1023px]:w-full">
      <bva-guide-panel [api]="api" [images]="images" />
    </div>
    <div
      data-tour="vista"
      [class]="'sticky top-[calc(var(--spacing-header)+1rem)] h-[calc(100svh-var(--spacing-header)-2rem)] min-h-130 transition-[height] duration-520 ease-brand max-[1023px]:top-[calc(var(--spacing-header)+0.5rem)] max-[1023px]:z-30 max-[1023px]:order-1 max-[1023px]:min-h-65 max-[1023px]:w-full ' + mobileHeight()"
    >
      <bva-preview-frame
        [draft]="api.draft()"
        [logoUrl]="logo.url()"
        [coverUrl]="cover.url()"
        [stepId]="api.stepId()"
        [device]="api.state().device"
        (deviceChange)="api.actions.setDevice($event)"
        [publish]="api.state().publish"
        [stage]="api.state().stage"
        [onEditZone]="editZone"
      >
        <bva-preview-size-toggle [large]="size.large()" (toggled)="size.toggle()" />
      </bva-preview-frame>
    </div>
  `,
})
export class BlankPreviewBuilder {
  protected readonly logo = useLocalImage()
  protected readonly cover = useLocalImage()
  protected readonly images = { logo: this.logo, cover: this.cover }
  protected readonly size = usePreviewSize()
  protected readonly api = useBlankPreview(() => this.cover.url())
  protected readonly theme = computed(() => previewTheme(this.api.draft().color))
  protected readonly font = computed(() => fontFamily(this.api.draft().font))
  protected readonly mobileHeight = computed(() => (this.size.large() ? 'max-[1023px]:h-[72svh]' : 'max-[1023px]:h-[40svh]'))
  protected readonly editZone = (zone: PreviewZoneId) => {
    if (this.size.large()) this.size.toggle()
    this.api.actions.goTo(ZONE_STEP[zone])
  }
}
