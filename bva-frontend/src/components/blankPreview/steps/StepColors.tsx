import ChoiceTile from '../../ui/ChoiceTile'
import { blankPreview, clientSite } from '../../../content/es'
import { fontFamily } from '../../../utils/blankPreview'
import type { StepProps } from './stepTypes'

const { fields, colors, fonts } = blankPreview

/** Paso 3: color de la marca (seis sugeridos u otro cualquiera) y letra de los títulos. */
export default function StepColors({ draft, actions }: StepProps) {
  const custom = !colors.some((c) => c.value === draft.color.toLowerCase())
  return (
    <div className="flex flex-col gap-6">
      <div role="group" aria-label={fields.color} className="flex flex-col gap-3">
        <span aria-hidden="true" className="text-[0.9rem] font-semibold">
          {fields.color}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          {colors.map((color) => (
            <ChoiceTile
              key={color.value}
              label={color.label}
              selected={draft.color.toLowerCase() === color.value}
              onSelect={() => actions.setField('color', color.value)}
              className="flex flex-col items-center gap-1.5 p-2 pb-1.5 [&>span:last-child]:top-0 [&>span:last-child]:right-0"
            >
              <span
                aria-hidden="true"
                className="block size-10 rounded-full"
                style={{ background: color.value }}
              />
              <span aria-hidden="true" className="text-[0.7rem] font-semibold text-muted">
                {color.label}
              </span>
            </ChoiceTile>
          ))}
          <label
            className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-md border p-2 pb-1.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue ${custom ? 'border-blue shadow-[0_0_0_3px_rgba(47,91,255,0.18)]' : 'border-line hover:border-ink'}`}
          >
            <span
              aria-hidden="true"
              className="block size-10 rounded-full bg-[conic-gradient(#f43f5e,#f59e0b,#22c55e,#06b6d4,#6366f1,#d946ef,#f43f5e)]"
            />
            <span className="text-[0.7rem] font-semibold text-muted">{fields.customColor}</span>
            <input
              type="color"
              value={draft.color}
              onChange={(event) => actions.setField('color', event.target.value)}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      <div role="group" aria-label={clientSite.layoutLabel} className="flex flex-col gap-3">
        <span aria-hidden="true" className="text-[0.9rem] font-semibold">
          {clientSite.layoutLabel}
        </span>
        <div className="grid grid-cols-3 gap-2.5 max-[420px]:grid-cols-1">
          {clientSite.layouts.map((l) => (
            <ChoiceTile
              key={l.id}
              selected={draft.layout === l.id}
              onSelect={() => actions.setField('layout', l.id)}
              className="flex flex-col gap-1 px-3.5 py-3 pr-7"
            >
              <span className="font-semibold">{l.label}</span>
              <span className="text-[0.75rem] leading-snug text-muted">{l.hint}</span>
            </ChoiceTile>
          ))}
        </div>
      </div>

      <div role="group" aria-label={fields.font} className="flex flex-col gap-3">
        <span aria-hidden="true" className="text-[0.9rem] font-semibold">
          {fields.font}
        </span>
        <div className="grid grid-cols-3 gap-3">
          {fonts.map((font) => (
            <ChoiceTile
              key={font.id}
              selected={draft.font === font.id}
              onSelect={() => actions.setField('font', font.id)}
              className="flex flex-col items-start gap-1 px-4 py-3"
            >
              <span
                aria-hidden="true"
                className="text-[1.6rem] leading-none font-bold"
                style={{ fontFamily: fontFamily(font.id) }}
              >
                Aa
              </span>
              <span className="text-[0.8rem] font-semibold text-muted">{font.label}</span>
            </ChoiceTile>
          ))}
        </div>
      </div>
    </div>
  )
}
