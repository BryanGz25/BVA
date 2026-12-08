import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { BlocksEditor } from '../blankPreview/blocks/blocks-editor'
import { moveBlock, normalizeBlocks, sanitizeBlock, sanitizeContent, toggleBlock, type BlockContent } from '../../utils/blocks'
import type { DemoTenant } from '../../config/adminDemo'

/**
 * Secciones de la página blanca de una empresa, desde el panel: el super administrador usa el
 * mismo editor de bloques que el cliente en el asistente. El plan lo cambia en «Plan y cobro».
 */
@Component({
  selector: 'bva-admin-blocks',
  imports: [BlocksEditor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-blocks-editor
      [blocks]="blocks()"
      [blockContent]="content()"
      [plan]="tenant().plan"
      [template]="tenant().site.content ?? tenant().site.template"
      (toggle)="changed.emit({ blocks: toggle($event) })"
      (move)="changed.emit({ blocks: move($event.id, $event.dir) })"
      (content)="edit($event.id, $event.value)"
      (reset)="clear($event)"
    />
  `,
})
export class AdminBlocks {
  readonly tenant = input.required<DemoTenant>()
  readonly changed = output<Partial<DemoTenant['site']>>()
  protected readonly blocks = computed(() => normalizeBlocks(this.tenant().site.blocks))
  protected readonly content = computed(() => sanitizeContent(this.tenant().site.blockContent))

  protected toggle(id: Parameters<typeof toggleBlock>[1]) {
    return toggleBlock(this.blocks(), id)
  }
  protected move(id: Parameters<typeof moveBlock>[1], dir: -1 | 1) {
    return moveBlock(this.blocks(), id, dir)
  }
  protected edit(id: Parameters<typeof sanitizeBlock>[0], value: unknown) {
    const clean = sanitizeBlock(id, value)
    if (clean) this.changed.emit({ blockContent: { ...this.content(), [id]: clean } as BlockContent })
  }
  protected clear(id: string) {
    const rest = { ...this.content() }
    delete (rest as Record<string, unknown>)[id]
    this.changed.emit({ blockContent: rest })
  }
}
