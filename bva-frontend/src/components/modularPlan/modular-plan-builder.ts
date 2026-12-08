import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { PlanGuidePanel } from './plan-guide-panel'
import { PanelPreview } from './panel/panel-preview'
import { PlanViewToggle } from './plan-view-toggle'
import { PlanSitePreview } from './plan-site-preview'
import { PreviewSizeToggle } from '../ui/preview-size-toggle'
import { useModularPlan } from '../../hooks/useModularPlan'
import { useModuleDemo } from '../../hooks/useModuleDemo'
import { useLocalImage } from '../../hooks/useLocalImage'
import { usePlanView, usePreviewSize } from '../../hooks/useWizardUi'
import { previewTheme } from '../../utils/blankPreview'

/**
 * Armado del plan modular: a la izquierda el asistente con la mensualidad, a la derecha el panel
 * de administración con la marca del cliente y solo los módulos activos, que se pueden probar.
 * En celular el panel va arriba, fijo, y se puede ampliar o reducir.
 */
@Component({
  selector: 'bva-modular-plan-builder',
  imports: [PlanGuidePanel, PanelPreview, PlanViewToggle, PlanSitePreview, PreviewSizeToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'grid grid-cols-[minmax(340px,440px)_minmax(0,1fr)] items-start gap-8 max-[1023px]:flex max-[1023px]:flex-col max-[1023px]:gap-5',
    '[style.--pv-accent]': 'theme().accent',
    '[style.--pv-on-accent]': 'theme().onAccent',
  },
  template: `
    <div class="max-[1023px]:order-2 max-[1023px]:w-full"><bva-plan-guide-panel [api]="api" [logo]="logo" /></div>
    <div
      data-tour="vista"
      [class]="'sticky top-[calc(var(--spacing-header)+1rem)] h-[calc(100svh-var(--spacing-header)-2rem)] min-h-130 transition-[height] duration-520 ease-brand max-[1023px]:top-[calc(var(--spacing-header)+0.5rem)] max-[1023px]:z-30 max-[1023px]:order-1 max-[1023px]:min-h-65 max-[1023px]:w-full ' + mobileHeight()"
    >
      <div class="flex h-full min-h-0 flex-col gap-3">
        <bva-plan-view-toggle [view]="planView.view()" (changed)="planView.setView($event)" />
        @if (planView.view() === 'pagina') {
          <bva-plan-site-preview [state]="api.state()" [logoUrl]="logo.url()">
            <bva-preview-size-toggle [large]="size.large()" (toggled)="size.toggle()" />
          </bva-plan-site-preview>
        } @else {
          <bva-panel-preview [state]="api.state()" [quote]="api.quote()" [logoUrl]="logo.url()" [uses]="demo.uses()" [canGoTo]="true" (tried)="demo.tryModule($event)" (goTo)="api.actions.goTo($event)">
            <bva-preview-size-toggle [large]="size.large()" (toggled)="size.toggle()" />
          </bva-panel-preview>
        }
      </div>
    </div>
  `,
})
export class ModularPlanBuilder {
  protected readonly api = useModularPlan()
  protected readonly demo = useModuleDemo()
  protected readonly logo = useLocalImage()
  protected readonly size = usePreviewSize()
  protected readonly planView = usePlanView()
  protected readonly theme = computed(() => previewTheme(this.api.state().color))
  protected readonly mobileHeight = computed(() => (this.size.large() ? 'max-[1023px]:h-[72svh]' : 'max-[1023px]:h-[40svh]'))
}
