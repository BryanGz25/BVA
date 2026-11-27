import { admin, blankPreview, clientSite } from '../../content/es'
import type { DemoTenant } from '../../config/adminDemo'

type Props = {
  tenant: DemoTenant
  onChange: (id: number, design: Partial<DemoTenant['site']>) => void
}

const CHIP =
  'min-h-10 cursor-pointer rounded-md border px-3 text-sm font-semibold transition-colors'
const chip = (on: boolean) =>
  `${CHIP} ${on ? 'border-blue bg-blue text-white' : 'border-line hover:border-ink'}`
const { design: text } = admin

/** Diseño de la página de la empresa: estilo, color de marca y letra de los títulos. */
export default function AdminDesign({ tenant, onChange }: Props) {
  const { site } = tenant
  const layout = site.layout ?? 'clasico'
  const font = site.font ?? 'moderna'
  return (
    <div className="grid gap-5">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{text.layout}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {clientSite.layouts.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={layout === l.id}
              onClick={() => onChange(tenant.id, { layout: l.id })}
              className={`flex flex-col items-start gap-0.5 py-2 text-left ${chip(layout === l.id)}`}
            >
              {l.label}
              <span
                className={`text-xs font-normal ${layout === l.id ? 'text-white/80' : 'text-muted'}`}
              >
                {l.hint}
              </span>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{text.color}</legend>
        <div className="flex flex-wrap items-center gap-2">
          {blankPreview.colors.map((c) => (
            <button
              key={c.value}
              type="button"
              aria-label={c.label}
              aria-pressed={site.color === c.value}
              onClick={() => onChange(tenant.id, { color: c.value })}
              className={`size-9 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 ${site.color === c.value ? 'border-ink ring-2 ring-blue ring-offset-2' : 'border-white shadow'}`}
              style={{ background: c.value }}
            />
          ))}
          <label className="flex items-center gap-2 text-xs text-muted">
            <input
              type="color"
              value={site.color}
              onChange={(e) => onChange(tenant.id, { color: e.target.value })}
              className="size-9 cursor-pointer rounded-md border border-line"
            />
            {blankPreview.fields.customColor}
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{text.font}</legend>
        <div className="flex flex-wrap gap-2">
          {blankPreview.fonts.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={font === f.id}
              onClick={() => onChange(tenant.id, { font: f.id })}
              className={chip(font === f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
