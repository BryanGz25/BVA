import TextInput from '../../ui/TextInput'
import TextArea from '../../ui/TextArea'
import StringList from './StringList'
import { BLOCKS, type EditableBlockId, type TextFieldDef } from '../../../config/blocks'
import { blankListItem, editListItem, removeListItem } from '../../../utils/blocks'
import { blocks as text } from '../../../content/es'

type BlockEditorProps = {
  id: EditableBlockId
  /** Contenido actual del bloque (propio o del rubro). */
  value: unknown
  onChange: (value: unknown) => void
}

type Row = Record<string, string>
const labelsOf = (id: EditableBlockId): Record<string, string> =>
  ('fields' in text.items[id] ? text.items[id].fields : {}) as Record<string, string>

function Field({ id, def, label, value, onChange }: { id: string; def: TextFieldDef; label: string; value: string; onChange: (v: string) => void }) {
  return def.multiline ? (
    <TextArea id={id} name={def.key} label={label} value={value} rows={3} onChange={(e) => onChange(e.target.value)} />
  ) : (
    <TextInput id={id} name={def.key} label={label} value={value} maxLength={def.max} onChange={(e) => onChange(e.target.value)} />
  )
}

/**
 * Editor genérico de un bloque: dibuja sus campos a partir del registro (config/blocks.ts).
 * Un bloque nuevo con campos de texto o listas no necesita un editor propio.
 */
export default function BlockEditor({ id, value, onChange }: BlockEditorProps) {
  const editor = BLOCKS[id].editor
  const labels = labelsOf(id)

  if (editor.kind === 'record') {
    const record = (value ?? {}) as Record<string, unknown>
    const strings = editor.strings
    return (
      <div className="flex flex-col gap-4">
        {editor.fields.map((f) => (
          <Field
            key={f.key}
            id={`blk-${id}-${f.key}`}
            def={f}
            label={labels[f.key] ?? f.key}
            value={String(record[f.key] ?? '')}
            onChange={(v) => onChange({ ...record, [f.key]: v })}
          />
        ))}
        {strings && (
          <StringList
            idPrefix={`blk-${id}-${strings.key}`}
            label={labels[strings.key] ?? strings.key}
            items={(record[strings.key] as string[] | undefined) ?? []}
            max={strings.maxItems}
            min={0}
            onChange={(list) => onChange({ ...record, [strings.key]: list })}
          />
        )}
      </div>
    )
  }

  if (editor.kind === 'strings') {
    return (
      <StringList
        idPrefix={`blk-${id}`}
        label={labels.caption ?? text.item(1)}
        items={(value as string[] | undefined) ?? []}
        max={editor.maxItems}
        min={editor.minItems}
        onChange={onChange}
      />
    )
  }

  if (editor.kind !== 'list') return null
  const rows = (value as Row[] | undefined) ?? []
  return (
    <div className="flex flex-col gap-3">
      {rows.map((row, i) => (
        <fieldset key={i} className="m-0 flex flex-col gap-3 rounded-md border border-line bg-white p-3.5">
          <legend className="px-1 text-[0.8rem] font-semibold text-muted">{text.item(i + 1)}</legend>
          {editor.fields.map((f) => (
            <Field
              key={f.key}
              id={`blk-${id}-${i}-${f.key}`}
              def={f}
              label={labels[f.key] ?? f.key}
              value={row[f.key] ?? ''}
              onChange={(v) => onChange(editListItem(rows, i, f.key, v))}
            />
          ))}
          <button
            type="button"
            onClick={() => onChange(removeListItem(rows, i))}
            disabled={rows.length <= editor.minItems}
            className="self-end cursor-pointer rounded-sm px-2 py-1 text-[0.8rem] font-semibold text-error hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40"
          >
            {text.remove(i + 1)}
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        onClick={() => onChange([...rows, blankListItem(id)])}
        disabled={rows.length >= editor.maxItems}
        className="min-h-11 cursor-pointer rounded-md border border-dashed border-muted-on-dark text-[0.9rem] font-semibold hover:border-ink hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        + {text.add} ({text.limit(rows.length, editor.maxItems)})
      </button>
    </div>
  )
}
