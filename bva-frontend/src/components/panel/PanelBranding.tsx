import AdminCard from '../admin/AdminCard'
import SubmitRow from '../ui/SubmitRow'
import TextInput from '../ui/TextInput'
import DecorPicker from '../ui/DecorPicker'
import { useBranding } from '../../hooks/useBranding'
import { HEX_COLOR } from '../../utils/branding'
import type { TenantInfo } from '../../services/tenantPanelService'
import { decor as decorText, panel } from '../../content/es'

const { branding: text } = panel

/** Marca de la empresa (dueño y administrador): color principal y logo, con vista previa. */
export default function PanelBranding({ tenant, onSaved }: { tenant: TenantInfo; onSaved: (tenant: TenantInfo) => void }) {
  const form = useBranding(tenant, onSaved)
  const preview = HEX_COLOR.test(form.color) ? form.color : tenant.primaryColor
  return (
    <AdminCard title={text.title} lead={text.lead}>
      <form
        noValidate
        className="grid gap-4 p-0.5"
        onSubmit={(e) => {
          e.preventDefault()
          void form.submit()
        }}
      >
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
          <TextInput id="brand-color" name="primaryColor" label={text.color} maxLength={7} value={form.color} onChange={(e) => form.setColor(e.target.value)} />
          <input type="color" aria-label={text.picker} value={preview} onChange={(e) => form.setColor(e.target.value)} className="h-12 w-20 cursor-pointer rounded-md border border-edge bg-surface" />
        </div>
        <TextInput id="brand-logo" name="logoUrl" type="url" label={text.logo} maxLength={500} value={form.logoUrl} onChange={(e) => form.setLogoUrl(e.target.value)} />
        <div className="flex items-center gap-3 rounded-md border-l-4 bg-subtle p-4" style={{ borderColor: preview }}>
          <span aria-hidden="true" className="size-10 shrink-0 rounded-md" style={{ backgroundColor: preview }} />
          <span className="font-display text-lg font-semibold wrap-break-word">{tenant.name}</span>
        </div>
        <section aria-label={text.decorTitle} className="grid gap-3 border-t border-edge pt-4">
          <div>
            <h3 className="m-0 text-base font-semibold">{text.decorTitle}</h3>
            <p className="m-0 mt-1 text-sm text-dim">{text.decorLead}</p>
          </div>
          <DecorPicker name="tenant-decor" value={form.decor} onChange={form.setDecor} />
          <p className="m-0 text-xs text-dim">{decorText.note}</p>
        </section>
        <p className="text-sm text-dim">{text.note}</p>
        <SubmitRow state={form.state} label={text.save} sendingLabel={text.saving} />
      </form>
    </AdminCard>
  )
}
