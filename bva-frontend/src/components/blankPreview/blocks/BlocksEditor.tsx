import BlockRow from './BlockRow'
import BlockEditor from './BlockEditor'
import { BLOCKS, type BlankBlockId, type BlankPlanId, type EditableBlockId } from '../../../config/blocks'
import { useOpenOne } from '../../../hooks/useWizardUi'
import { blockValue, canMove, isAllowed, isEditable, minPlanFor, visibleBlocks, type BlockContent, type BlockState } from '../../../utils/blocks'
import { extrasFor } from '../../../utils/siteModel'
import { blocks as text, pricing } from '../../../content/es'

/** Lo que el editor necesita: los bloques de la página y cómo cambiarlos. */
export type BlocksEditorProps = {
  blocks: readonly BlockState[]
  content: BlockContent
  plan: string
  template: string
  onToggle: (id: BlankBlockId) => void
  onMove: (id: BlankBlockId, dir: -1 | 1) => void
  onContent: (id: EditableBlockId, value: unknown) => void
  onReset: (id: EditableBlockId) => void
  /** Cambiar al plan que incluye una sección (en el asistente; en el panel no se ofrece). */
  onUpgrade?: (plan: BlankPlanId) => void
  /** Ir al paso que edita la portada, los productos o el contacto (solo en el asistente). */
  onGoToStep?: (step: 'textos' | 'servicios' | 'contacto') => void
}

const planName = (id: string) => pricing.blankPlans.find((p) => p.id === id)?.name ?? id

/**
 * Editor de secciones por bloques: ordenar, mostrar u ocultar, editar textos y ver con candado lo
 * de un plan superior. Lo usan el asistente de la página blanca y el panel de administración.
 */
export default function BlocksEditor(p: BlocksEditorProps) {
  const editor = useOpenOne<EditableBlockId>()
  const extras = extrasFor(p.template)
  const shown = visibleBlocks(p.blocks, p.plan).length
  const total = p.blocks.filter((b) => isAllowed(b.id, p.plan)).length

  const actionFor = (id: BlankBlockId) => {
    if (isEditable(id)) return { label: editor.open === id ? text.done : text.edit, onClick: () => editor.toggle(id) }
    const def = BLOCKS[id].editor
    if (def.kind !== 'step' || !p.onGoToStep) return undefined
    const go = p.onGoToStep
    return { label: `${text.goToStep}: ${text.items[id].name}`, onClick: () => go(def.step) }
  }

  return (
    <div className="flex flex-col gap-3">
      <p aria-live="polite" className="text-[0.85rem] font-semibold text-muted">{text.count(shown, total)}</p>
      <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
        {p.blocks.map((block) => {
          const { id } = block
          const editing = isEditable(id) && editor.open === id
          return (
            <BlockRow
              key={id}
              id={id}
              on={block.on}
              allowed={isAllowed(id, p.plan)}
              planName={planName(minPlanFor(id))}
              canUp={canMove(p.blocks, id, -1)}
              canDown={canMove(p.blocks, id, 1)}
              editing={editing}
              custom={isEditable(id) && p.content[id] !== undefined}
              onToggle={() => p.onToggle(id)}
              onMove={(dir) => p.onMove(id, dir)}
              onUpgrade={p.onUpgrade ? () => p.onUpgrade?.(minPlanFor(id)) : undefined}
              action={actionFor(id)}
            >
              {editing && isEditable(id) && (
                <div className="flex flex-col gap-3 border-t border-line pt-3 animate-[fade-in_240ms_ease-out_both]">
                  <BlockEditor id={id} value={blockValue(id, extras, p.content)} onChange={(v) => p.onContent(id, v)} />
                  {p.content[id] !== undefined && (
                    <button type="button" onClick={() => p.onReset(id)} className="self-start cursor-pointer text-[0.8rem] font-semibold text-muted underline underline-offset-4 hover:text-ink">
                      {text.reset}
                    </button>
                  )}
                </div>
              )}
            </BlockRow>
          )
        })}
      </ol>
    </div>
  )
}
