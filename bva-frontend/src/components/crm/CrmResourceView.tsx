import { Fragment, type ReactNode } from 'react'
import AdminCard from '../admin/AdminCard'
import PanelState from '../panel/PanelState'
import StatusMessage from '../ui/StatusMessage'
import { useCrmResource } from '../../hooks/useCrmResource'
import { crm } from '../../content/es'
import type { CrmResource } from '../../utils/crm'
import { actionsFor, canDo } from '../../utils/crmAccess'
import type { TenantRole } from '../../services/tenantPanelService'
import CrmOpenPanel from './CrmOpenPanel'
import CrmPager from './CrmPager'
import CrmRowItem from './CrmRowItem'
import CrmToolbar from './CrmToolbar'

/** Lista de un módulo con búsqueda, filtros, estados de carga, error y vacío, y sus acciones. */
export default function CrmResourceView({ resource, role, children }: { resource: CrmResource; role: TenantRole; children?: ReactNode }) {
  const state = useCrmResource(resource)
  const { data, loading, error, reload } = state.list
  const text = crm.resources[resource.key]
  const items = data?.items ?? []
  return (
    <AdminCard title={text.title} lead={text.lead}>
      <div className="grid gap-4 p-0.5">
        {role === 'viewer' && <p className="rounded-md bg-mist p-3 text-sm text-muted">{crm.readOnly}</p>}
        <Fragment key={state.version}>{children}</Fragment>
        <CrmToolbar resource={resource} state={state} canCreate={Boolean(resource.create && canDo(role, resource.create.access))} />
        <StatusMessage tone={state.notice?.tone ?? 'neutral'}>{state.notice?.message}</StatusMessage>
        <CrmOpenPanel resource={resource} state={state} />
        <PanelState loading={loading} error={error} empty={!loading && !error && items.length === 0} emptyText={text.empty} onRetry={reload} />
        {!loading && !error && items.length > 0 && (
          <>
            {data?.total !== undefined && <p className="text-xs text-muted">{crm.count(data.total)}</p>}
            <ul className="m-0 grid list-none gap-3 p-0">
              {items.map((row) => (
                <CrmRowItem key={row.id} resource={resource} row={row} actions={actionsFor(resource, role, row)} onAction={state.run} />
              ))}
            </ul>
            <CrmPager page={state.filters.page} pages={data?.pages ?? 1} onPage={state.setPage} />
          </>
        )}
      </div>
    </AdminCard>
  )
}
