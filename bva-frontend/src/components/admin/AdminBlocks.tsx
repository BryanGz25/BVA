import BlocksEditor from '../blankPreview/blocks/BlocksEditor'
import { moveBlock, normalizeBlocks, sanitizeBlock, sanitizeContent, toggleBlock } from '../../utils/blocks'
import type { DemoTenant } from '../../config/adminDemo'

type Props = {
  tenant: DemoTenant
  onChange: (id: number, design: Partial<DemoTenant['site']>) => void
}

/**
 * Secciones de la página blanca de una empresa, desde el panel: el super administrador usa el
 * mismo editor de bloques que el cliente en el asistente. El plan lo cambia en «Plan y cobro».
 */
export default function AdminBlocks({ tenant, onChange }: Props) {
  const blocks = normalizeBlocks(tenant.site.blocks)
  const content = sanitizeContent(tenant.site.blockContent)
  const save = (design: Partial<DemoTenant['site']>) => onChange(tenant.id, design)
  return (
    <BlocksEditor
      blocks={blocks}
      content={content}
      plan={tenant.plan}
      template={tenant.site.content ?? tenant.site.template}
      onToggle={(id) => save({ blocks: toggleBlock(blocks, id) })}
      onMove={(id, dir) => save({ blocks: moveBlock(blocks, id, dir) })}
      onContent={(id, value) => {
        const clean = sanitizeBlock(id, value)
        if (clean) save({ blockContent: { ...content, [id]: clean } })
      }}
      onReset={(id) => {
        const rest = { ...content }
        delete rest[id]
        save({ blockContent: rest })
      }}
    />
  )
}
