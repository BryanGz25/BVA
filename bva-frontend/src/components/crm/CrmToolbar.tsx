import { useId } from 'react'
import Field from '../ui/Field'
import { FIELD_INPUT_CLASS } from '../ui/formClasses'
import { crm } from '../../content/es'
import { valueLabel, type CrmResource } from '../../utils/crm'
import type { CrmResourceState } from '../../hooks/useCrmResource'
import { PRIMARY_BUTTON, SMALL_BUTTON } from './crmClasses'

type Props = { resource: CrmResource; state: CrmResourceState; canCreate: boolean }

/** Búsqueda, filtros, exportación y botón de alta de una lista. */
export default function CrmToolbar({ resource, state, canCreate }: Props) {
  const id = useId()
  const { filters, filter } = state
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {resource.search && (
          <Field id={`${id}-q`} label={crm.search}>
            <input id={`${id}-q`} type="search" value={state.search} onChange={(e) => state.setSearch(e.target.value)} className={FIELD_INPUT_CLASS} />
          </Field>
        )}
        {resource.statuses && (
          <Field id={`${id}-status`} label={crm.status}>
            <select id={`${id}-status`} value={filters.status} onChange={(e) => filter('status', e.target.value)} className={FIELD_INPUT_CLASS}>
              <option value="">{crm.all}</option>
              {resource.statuses.map((s) => (
                <option key={s} value={s}>{valueLabel(s, resource.labels)}</option>
              ))}
            </select>
          </Field>
        )}
        {resource.dates &&
          (['from', 'to'] as const).map((key) => (
            <Field key={key} id={`${id}-${key}`} label={crm[key]}>
              <input id={`${id}-${key}`} type="date" value={filters[key]} onChange={(e) => filter(key, e.target.value)} className={FIELD_INPUT_CLASS} />
            </Field>
          ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {resource.create && canCreate && (
          <button type="button" onClick={() => state.show({ type: 'create' })} className={PRIMARY_BUTTON}>
            {crm.resources[resource.key].add}
          </button>
        )}
        {resource.csv && (
          <button type="button" onClick={() => void state.exportCsv()} disabled={state.exporting} className={SMALL_BUTTON}>
            {state.exporting ? crm.exporting : crm.exportCsv}
          </button>
        )}
      </div>
    </div>
  )
}
