import AdminCard from './AdminCard'
import { BTN_LINE, BTN_MAIN, Feedback, INPUT, formatDay } from './LiveUi'
import type { useAdminSettings } from '../../hooks/useAdminSettings'
import { withIva } from '../../config/pricing'
import { MODULE_LABELS, type ModuleKey } from '../../config/adminDemo'
import { formatColones } from '../../utils/pricing'
import { adminLive } from '../../content/es'

const text = adminLive.settings
type Settings = ReturnType<typeof useAdminSettings>
type Group = 'blankPlans' | 'modules' | 'modularBase' | 'monthlyCap'

function PriceField({ label, value, fallback, onChange }: { label: string; value: string; fallback: number; onChange: (value: string) => void }) {
  const net = /^\d+$/.test(value) ? Number(value) : null
  return (
    <label className="flex flex-col gap-1 text-xs font-semibold">
      {label}
      <input inputMode="numeric" value={value} maxLength={7} onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))} className={`${INPUT} tabular-nums`} />
      <span className="font-normal text-dim">
        {net !== null ? text.withIva(formatColones(withIva(net))) : '—'} · {text.byDefault(formatColones(fallback))}
      </span>
    </label>
  )
}

/** Precios del sitio sin IVA: planes de la página blanca, página modular y cada módulo. */
export default function SettingsPricing({ s }: { s: Settings }) {
  const view = s.current?.pricing
  const draft = s.draft
  if (!view || !draft) return null
  const field = (group: Group, key: string, label: string, fallback: number, value: string) => (
    <PriceField key={`${group}-${key}`} label={label} value={value} fallback={fallback} onChange={(v) => s.setPrice(group, key, v)} />
  )
  const grid = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'
  return (
    <AdminCard title={text.pricingTitle} lead={text.pricingLead}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void s.save()
        }}
        className="grid gap-6"
      >
        <fieldset className="m-0 grid gap-3 border-0 p-0">
          <legend className="mb-3 text-sm font-semibold">{text.blank}</legend>
          <div className={grid}>
            {Object.entries(draft.blankPlans).map(([key, value]) => field('blankPlans', key, text.blankPlans[key] ?? key, view.defaults.blankPlans[key] ?? 0, value))}
          </div>
        </fieldset>
        <fieldset className="m-0 grid gap-3 border-0 p-0">
          <legend className="mb-3 text-sm font-semibold">{text.modular}</legend>
          <div className={grid}>
            {field('modularBase', '', text.modularBase, view.defaults.modularBase, draft.modularBase)}
            {field('monthlyCap', '', text.monthlyCap, view.defaults.monthlyCap, draft.monthlyCap)}
          </div>
        </fieldset>
        <fieldset className="m-0 grid gap-3 border-0 p-0">
          <legend className="mb-3 text-sm font-semibold">{text.modules}</legend>
          <div className={grid}>
            {Object.entries(draft.modules).map(([key, value]) => field('modules', key, MODULE_LABELS[key as ModuleKey] ?? key, view.defaults.modules[key] ?? 0, value))}
          </div>
        </fieldset>
        <p className="m-0 text-xs text-dim">{view.custom && view.updatedAt ? text.changedBy(view.updatedBy, formatDay(view.updatedAt)) : text.usingDefaults}</p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={s.pricing.busy} className={BTN_MAIN}>{text.save}</button>
          {view.custom && <button type="button" disabled={s.pricing.busy} onClick={() => void s.reset()} className={BTN_LINE}>{text.reset}</button>}
          <Feedback state={s.pricing.state} />
        </div>
      </form>
    </AdminCard>
  )
}
