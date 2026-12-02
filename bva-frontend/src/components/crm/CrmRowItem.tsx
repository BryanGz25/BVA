import LogisticsRoute from './LogisticsRoute'
import { valueLabel, type CrmAction, type CrmResource, type CrmRow } from '../../utils/crm'
import { BADGE_TONE, SMALL_BUTTON } from './crmClasses'

type Props = { resource: CrmResource; row: CrmRow; actions: CrmAction[]; onAction: (action: CrmAction, row: CrmRow) => void }

/** Una tarjeta por registro: título, estado, datos y acciones permitidas. Sirve igual en celular. */
export default function CrmRowItem({ resource, row, actions, onAction }: Props) {
  const badge = resource.badge?.(row)
  const title = resource.title(row)
  const details = resource.details(row).filter(Boolean)
  return (
    <li className="grid gap-2 rounded-md border border-edge p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 font-semibold wrap-break-word">{title}</p>
        {badge && <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE_TONE[badge.tone]}`}>{valueLabel(badge.value, resource.labels)}</span>}
      </div>
      {details.length > 0 && <p className="text-sm wrap-break-word text-dim">{details.join(' · ')}</p>}
      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {actions.map((action) => (
            <button key={action.id} type="button" onClick={() => onAction(action, row)} aria-label={`${action.label}: ${title}`} className={SMALL_BUTTON}>
              {action.label}
            </button>
          ))}
        </div>
      )}
      {resource.key === 'dispatches' && <LogisticsRoute id={row.id} writable={actions.length > 0 && !['delivered', 'cancelled'].includes(String(row.status))} />}
    </li>
  )
}
