import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { BlockRow } from './block-row'
import { BlockEditor } from './block-editor'
import { BLOCKS, type BlankBlockId, type BlankPlanId, type EditableBlockId } from '../../../config/blocks'
import { useOpenOne } from '../../../hooks/useWizardUi'
import { blockValue, canMove, isAllowed, isEditable, minPlanFor, visibleBlocks, type BlockContent, type BlockState } from '../../../utils/blocks'
import { extrasFor } from '../../../utils/siteModel'
import { blocks as text, pricing } from '../../../content/es'

type StepTarget = 'textos' | 'servicios' | 'contacto'

const planName = (id: string) => pricing.blankPlans.find((p) => p.id === id)?.name ?? id

/**
 * Editor de secciones por bloques: ordenar, mostrar u ocultar, editar textos y ver con candado lo
 * de un plan superior. Lo usan el asistente de la página blanca y el panel de administración.
 * Sin escuchar `upgrade` ni `goToStep` (panel), el candado solo informa y no hay botón de paso.
 */
@Component({
  selector: 'bva-blocks-editor',
  imports: [BlockRow, BlockEditor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-3' },
  template: `
    <p aria-live="polite" class="text-[0.85rem] font-semibold text-muted">{{ text.count(shown(), total()) }}</p>
    <ol class="m-0 flex list-none flex-col gap-2.5 p-0">
      @for (block of blocks(); track block.id) {
        @let id = block.id;
        @let editing = isEditing(id);
        <bva-block-row
          [id]="id"
          [on]="block.on"
          [allowed]="allowed(id)"
          [planName]="planOf(id)"
          [canUp]="up(id)"
          [canDown]="down(id)"
          [editing]="editing"
          [custom]="isCustom(id)"
          [upgradable]="upgradable()"
          [action]="actionFor(id)"
          (toggle)="toggle.emit(id)"
          (move)="move.emit({ id, dir: $event })"
          (upgrade)="upgrade.emit(minPlan(id))"
          (actionClick)="onAction(id)"
        >
          @if (editing) {
            <div class="flex animate-[fade-in_240ms_ease-out_both] flex-col gap-3 border-t border-line pt-3">
              <bva-block-editor [id]="editableId(id)" [value]="valueOf(id)" (changed)="content.emit({ id: editableId(id), value: $event })" />
              @if (isCustom(id)) {
                <button type="button" (click)="reset.emit(editableId(id))" class="cursor-pointer self-start text-[0.8rem] font-semibold text-muted underline underline-offset-4 hover:text-ink">{{ text.reset }}</button>
              }
            </div>
          }
        </bva-block-row>
      }
    </ol>
  `,
})
export class BlocksEditor {
  readonly blocks = input.required<readonly BlockState[]>()
  readonly blockContent = input.required<BlockContent>()
  readonly plan = input.required<string>()
  readonly template = input.required<string>()
  /** Cambiar al plan que incluye una sección (en el asistente; en el panel no se ofrece). */
  readonly upgradable = input(false)
  /** Ir al paso que edita la portada, los productos o el contacto (solo en el asistente). */
  readonly steppable = input(false)
  readonly toggle = output<BlankBlockId>()
  readonly move = output<{ id: BlankBlockId; dir: -1 | 1 }>()
  readonly content = output<{ id: EditableBlockId; value: unknown }>()
  readonly reset = output<EditableBlockId>()
  readonly upgrade = output<BlankPlanId>()
  readonly goToStep = output<StepTarget>()

  protected readonly text = text
  private readonly editor = useOpenOne<EditableBlockId>()
  private readonly extras = computed(() => extrasFor(this.template()))
  protected readonly shown = computed(() => visibleBlocks(this.blocks(), this.plan()).length)
  protected readonly total = computed(() => this.blocks().filter((b) => isAllowed(b.id, this.plan())).length)

  protected allowed(id: BlankBlockId) {
    return isAllowed(id, this.plan())
  }
  protected minPlan(id: BlankBlockId) {
    return minPlanFor(id)
  }
  protected planOf(id: BlankBlockId) {
    return planName(minPlanFor(id))
  }
  protected up(id: BlankBlockId) {
    return canMove(this.blocks(), id, -1)
  }
  protected down(id: BlankBlockId) {
    return canMove(this.blocks(), id, 1)
  }
  protected isEditing(id: BlankBlockId) {
    return isEditable(id) && this.editor.open() === id
  }
  protected isCustom(id: BlankBlockId) {
    return isEditable(id) && this.blockContent()[id] !== undefined
  }
  protected editableId(id: BlankBlockId) {
    return id as EditableBlockId
  }
  protected valueOf(id: BlankBlockId) {
    return blockValue(id as EditableBlockId, this.extras(), this.blockContent())
  }
  protected actionFor(id: BlankBlockId) {
    if (isEditable(id)) return { label: this.editor.open() === id ? text.done : text.edit }
    const def = BLOCKS[id].editor
    if (def.kind !== 'step' || !this.steppable()) return undefined
    return { label: `${text.goToStep}: ${text.items[id].name}` }
  }
  protected onAction(id: BlankBlockId) {
    if (isEditable(id)) {
      this.editor.toggle(id)
      return
    }
    const def = BLOCKS[id].editor
    if (def.kind === 'step') this.goToStep.emit(def.step)
  }
}
