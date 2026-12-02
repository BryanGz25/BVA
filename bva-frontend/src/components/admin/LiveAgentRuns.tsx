import AdminCard, { Table } from './AdminCard'
import PanelState from '../panel/PanelState'
import { BTN_LINE, InputField, SelectField, formatMoment } from './LiveUi'
import { useAdminRuns } from '../../hooks/useAdminSupport'
import { adminLive, adminSupport as text } from '../../content/es'

export default function LiveAgentRuns() {
  const runs = useAdminRuns()
  return <AdminCard title={text.runsTitle} lead={text.runsLead}>
    <div className="mb-4 flex flex-wrap gap-3">
      <InputField label={text.tenantFilter} value={runs.filters.tenantId} onChange={(value) => runs.filter('tenantId', value)} />
      <InputField label={text.agentFilter} value={runs.filters.agent} onChange={(value) => runs.filter('agent', value)} />
      <SelectField label={text.resultFilter} value={runs.filters.result} onChange={(value) => runs.filter('result', value)}>
        <option value="">{text.all}</option>
        {Object.entries(text.results).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </SelectField>
    </div>
    <PanelState loading={runs.loading} error={runs.error} empty={!runs.loading && !runs.error && !runs.data?.runs.length} emptyText={text.noRuns} onRetry={runs.reload} />
    {!runs.loading && !runs.error && !!runs.data?.runs.length && <Table paginate={false} head={[...text.runHead]} rows={runs.data.runs.map((run) => [formatMoment(run.executedAt), run.tenantName ?? run.tenantId, run.agent ?? '—', text.results[run.result], String(run.durationMs)])} />}
    <div className="mt-4 flex gap-3">
      <button className={BTN_LINE} disabled={runs.loading || !runs.hasPrev} onClick={runs.prev}>{adminLive.prev}</button>
      <button className={BTN_LINE} disabled={runs.loading || !!runs.error || (runs.data?.runs.length ?? 0) < 50} onClick={runs.next}>{adminLive.next}</button>
    </div>
  </AdminCard>
}
