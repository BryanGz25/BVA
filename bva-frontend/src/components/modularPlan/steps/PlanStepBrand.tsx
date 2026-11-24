import TextInput from '../../ui/TextInput'
import ChoiceTile from '../../ui/ChoiceTile'
import ImagePicker from '../../ui/ImagePicker'
import PreviewLogo from '../../ui/PreviewLogo'
import { blankPreview, modularPlan } from '../../../content/es'
import { displayName, type PanelStyle } from '../../../utils/modularPlan'
import type { ModularPlanApi } from '../../../hooks/useModularPlan'
import type { LocalImage } from '../../../hooks/useLocalImage'

type PlanStepBrandProps = { api: ModularPlanApi; logo: LocalImage }

const { brand } = modularPlan
const STYLES: PanelStyle[] = ['oscuro', 'claro']

/** Paso 4: logo, nombre, color y estilo del panel. Todo se ve al instante en la vista previa. */
export default function PlanStepBrand({ api, logo }: PlanStepBrandProps) {
  const { state, actions } = api
  const name = displayName(state)
  const custom = !blankPreview.colors.some((c) => c.value === state.color)
  return (
    <div className="flex flex-col gap-6">
      <TextInput
        id="plan-brand"
        name="brandName"
        label={brand.name}
        placeholder={name}
        value={state.brandName}
        onChange={(event) => actions.setBrandName(event.target.value)}
        autoComplete="organization"
      />
      <ImagePicker
        image={logo}
        label={brand.logo}
        uploadLabel={brand.logoButton}
        replaceLabel={brand.logoReplace}
        removeLabel={brand.logoRemove}
        preview={<PreviewLogo name={name} url={logo.url} shape="square" size={56} />}
      />
      <div role="group" aria-label={brand.color} className="flex flex-col gap-3">
        <span aria-hidden="true" className="text-[0.9rem] font-semibold">{brand.color}</span>
        <div className="flex flex-wrap gap-2.5">
          {blankPreview.colors.map((color) => (
            <ChoiceTile
              key={color.value}
              label={color.label}
              selected={state.color === color.value}
              onSelect={() => actions.setColor(color.value)}
              className="p-1.5 [&>span:last-child]:-top-1 [&>span:last-child]:-right-1"
            >
              <span aria-hidden="true" className="block size-9 rounded-full" style={{ background: color.value }} />
            </ChoiceTile>
          ))}
          <label
            className={`grid cursor-pointer place-items-center rounded-md border p-1.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue ${custom ? 'border-blue shadow-[0_0_0_3px_rgba(47,91,255,0.18)]' : 'border-line hover:border-ink'}`}
          >
            <span aria-hidden="true" className="block size-9 rounded-full bg-[conic-gradient(#f43f5e,#f59e0b,#22c55e,#06b6d4,#6366f1,#d946ef,#f43f5e)]" />
            <span className="sr-only">{brand.customColor}</span>
            <input type="color" value={state.color} onChange={(event) => actions.setColor(event.target.value)} className="sr-only" />
          </label>
        </div>
      </div>
      <div role="group" aria-label={brand.style} className="flex flex-col gap-3">
        <span aria-hidden="true" className="text-[0.9rem] font-semibold">{brand.style}</span>
        <div className="grid grid-cols-2 gap-3">
          {STYLES.map((style) => (
            <ChoiceTile key={style} selected={state.panelStyle === style} onSelect={() => actions.setPanelStyle(style)} className="flex items-center gap-3 p-3 pr-8">
              <span aria-hidden="true" className={`flex h-9 w-12 overflow-hidden rounded-sm border border-line ${style === 'oscuro' ? 'bg-mist' : 'bg-white'}`}>
                <span className={`w-4 ${style === 'oscuro' ? 'bg-ink' : 'bg-mist'}`} />
              </span>
              <span className="text-[0.9rem] font-semibold">{brand.styles[style]}</span>
            </ChoiceTile>
          ))}
        </div>
      </div>
    </div>
  )
}
