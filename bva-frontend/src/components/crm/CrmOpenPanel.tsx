import { crm } from '../../content/es'
import type { CrmResource } from '../../utils/crm'
import type { CrmResourceState } from '../../hooks/useCrmResource'
import CrmDetail from './CrmDetail'
import CrmForm from './CrmForm'
import { PRIMARY_BUTTON, SMALL_BUTTON } from './crmClasses'

/** Lo que está abierto sobre la lista: alta, edición, ficha o confirmación. */
export default function CrmOpenPanel({ resource, state }: { resource: CrmResource; state: CrmResourceState }) {
  const { open, close, done } = state
  if (!open) return null
  if (open.type === 'create') {
    if (!resource.create) return null
    return (
      <CrmForm title={crm.resources[resource.key].add} method="POST" path={resource.path} fields={resource.create.fields} onDone={done} onCancel={close} />
    )
  }
  const { action, row } = open
  const title = `${action.label}: ${resource.title(row)}`
  const key = `${action.id}-${row.id}`
  if (action.kind === 'detail') return <CrmDetail key={key} title={title} path={action.path(row)} sections={action.sections} onClose={close} />
  if (action.kind === 'form') {
    return (
      <CrmForm
        key={key}
        title={title}
        method={action.method}
        path={action.path(row)}
        fields={action.fields}
        row={action.prefill ? row : undefined}
        extra={action.body}
        onDone={done}
        onCancel={close}
      />
    )
  }
  return (
    <div role="alertdialog" aria-label={title} className="grid gap-3 rounded-md border border-error bg-surface p-4">
      <p className="font-semibold wrap-break-word">{title}</p>
      <p className="text-sm">{action.confirm}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void state.send(action, row)} className={PRIMARY_BUTTON}>{crm.confirm}</button>
        <button type="button" autoFocus onClick={close} className={SMALL_BUTTON}>{crm.cancel}</button>
      </div>
    </div>
  )
}
