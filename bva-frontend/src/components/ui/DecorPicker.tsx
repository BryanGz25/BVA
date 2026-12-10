import Garland from './Garland'
import { SEASON_STYLES } from '../../config/seasonalDecor'
import { DECOR_MODES, resolveDecor, type DecorMode } from '../../utils/seasons'
import { decor as text } from '../../content/es'

type Props = { value: DecorMode; onChange: (mode: DecorMode) => void; name: string }

/**
 * Elegir la decoración de temporada: tarjetas con el nombre, las fechas y una muestra. Debajo, una
 * vista previa de cómo se vería hoy (con «Según el calendario», la de la fecha actual o ninguna).
 */
export default function DecorPicker({ value, onChange, name }: Props) {
  const today = resolveDecor(value)
  return (
    <fieldset className="m-0 grid gap-4 border-0 p-0">
      <legend className="sr-only">{text.legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {DECOR_MODES.map((mode) => {
          const style = mode === 'off' || mode === 'auto' ? null : SEASON_STYLES[mode]
          return (
            <label
              key={mode}
              className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-3 text-sm transition-colors has-focus-visible:outline-2 has-focus-visible:outline-blue ${value === mode ? 'border-blue bg-blue/8' : 'border-edge hover:bg-subtle'}`}
            >
              <span className="flex items-center gap-2 font-semibold">
                <input type="radio" name={name} value={mode} checked={value === mode} onChange={() => onChange(mode)} className="size-4 accent-blue" />
                {text.modes[mode]}
              </span>
              <span className="text-xs text-dim">{text.hints[mode]}</span>
              {style && (
                <span aria-hidden="true" className="flex gap-1 pt-1">
                  {style.tones.map((t, i) => <span key={`${t.main}-${i}`} className="size-3 rounded-full border border-edge" style={{ background: `radial-gradient(circle at 35% 30%, ${t.light}, ${t.main} 55%, ${t.dark})` }} />)}
                </span>
              )}
            </label>
          )
        })}
      </div>
      <div className="grid gap-1">
        <p className="m-0 text-xs font-semibold text-dim">{text.previewTitle}</p>
        <div className="overflow-hidden rounded-lg border border-edge bg-linear-to-b from-[#0A0A0B] to-[#15151A] pb-3">
          {today ? <Garland style={SEASON_STYLES[today]} /> : <p className="m-0 p-3 text-sm text-zinc-400">{text.previewNone}</p>}
        </div>
      </div>
    </fieldset>
  )
}
