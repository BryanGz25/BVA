import Button from '../ui/Button'
import TextInput from '../ui/TextInput'
import { useSavingsCalculator } from '../../hooks/useSavingsCalculator'
import { PATHS } from '../../routing/paths'
import { SAVINGS_LIMITS } from '../../utils/savings'
import { formatColones } from '../../utils/pricing'
import { savings as text } from '../../content/es'

/** Calculadora simple: cuántas horas y cuánto dinero se podrían recuperar cada mes. */
export default function SavingsCalculator() {
  const calc = useSavingsCalculator()
  return (
    <section className="grid grid-cols-2 gap-6 rounded-lg border border-line bg-white p-6 max-[860px]:grid-cols-1" aria-labelledby="ahorro-title">
      <div className="flex flex-col gap-4">
        <h2 id="ahorro-title" className="text-[1.5rem]">{text.title}</h2>
        <p className="text-muted">{text.lead}</p>
        <TextInput id="ahorro-horas" name="hours" type="number" inputMode="decimal" min={0} max={SAVINGS_LIMITS.hours} label={text.hours} onBlur={calc.blurHours} value={calc.hours} onChange={(e) => calc.setHours(e.target.value)} />
        <p className="-mt-2 text-[0.8rem] text-muted">{text.hoursHelp}</p>
        <TextInput id="ahorro-costo" name="rate" type="number" inputMode="numeric" min={0} max={SAVINGS_LIMITS.rate} step={500} label={text.rate} onBlur={calc.blurRate} value={calc.rate} onChange={(e) => calc.setRate(e.target.value)} />
        <p className="-mt-2 text-[0.8rem] text-muted">{text.rateHelp}</p>
        <fieldset className="m-0 flex flex-wrap gap-2 border-0 p-0">
          <legend className="mb-2 text-[0.9rem] font-semibold">{text.share}</legend>
          {text.shareOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={calc.share === option.value}
              onClick={() => calc.setShare(option.value)}
              className={`min-h-11 cursor-pointer rounded-md border px-4 text-[0.875rem] font-semibold ${calc.share === option.value ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink'}`}
            >
              {option.label}
            </button>
          ))}
        </fieldset>
      </div>
      <div className="flex flex-col justify-center gap-3 rounded-lg bg-ink p-6 text-white">
        <div aria-live="polite" className="flex flex-col gap-2">
          <p className="text-[0.9rem] text-muted-on-dark">{text.resultLabel}</p>
          <p className="font-display text-[2.5rem] font-extrabold">{text.resultHours(String(calc.result.hours))}</p>
          <p className="text-[1.0625rem]">{text.resultMoney(formatColones(calc.result.money))}</p>
        </div>
        <p className="text-[0.8rem] text-muted-on-dark">{text.disclaimer}</p>
        <Button to={PATHS.contact} className="self-start">{text.cta}</Button>
      </div>
    </section>
  )
}
