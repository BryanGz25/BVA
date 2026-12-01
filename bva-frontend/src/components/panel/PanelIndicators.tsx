import AdminCard from '../admin/AdminCard'
import { useExchangeRate, useSpotWeather } from '../../hooks/usePanelIndicators'
import { panelExtras } from '../../content/es'

const { indicators: text } = panelExtras
const COLONES = new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', minimumFractionDigits: 2 })
/** La fecha llega como AAAA-MM-DD (o con hora): se formatea en UTC para no correr el día. */
const day = (value: string, options: Intl.DateTimeFormatOptions) => {
  const date = new Date(`${value.slice(0, 10)}T12:00:00Z`)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('es-CR', { ...options, timeZone: 'UTC' }).format(date)
}

function ExchangeCard() {
  const { data, loading, error } = useExchangeRate()
  return (
    <AdminCard title={text.fxTitle} lead={text.fxLead}>
      {loading && <p className="text-sm text-muted">{text.loading}</p>}
      {error && <p role="status" className="text-sm text-muted">{text.fxError}</p>}
      {data && !error && (
        <>
          <dl className="m-0 grid grid-cols-2 gap-3">
            {([[text.buy, data.buy], [text.sell, data.sell]] as const).map(([label, value]) => (
              <div key={label} className="rounded-md bg-mist p-4">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="m-0 mt-1 font-display text-2xl font-semibold">{COLONES.format(value)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-muted">{text.date(day(data.date, { day: 'numeric', month: 'long' }))}</p>
        </>
      )}
    </AdminCard>
  )
}

function WeatherCard() {
  const { data, loading, error, spotId, setSpotId } = useSpotWeather()
  return (
    <AdminCard title={text.weatherTitle} lead={text.weatherLead}>
      <label className="mb-3 flex items-center gap-2 text-sm font-semibold">
        {text.spot}
        <select value={spotId} onChange={(e) => setSpotId(e.target.value)} className="min-h-10 rounded-md border border-line bg-white px-3 font-normal">
          {text.spots.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </label>
      {loading && <p className="text-sm text-muted">{text.loading}</p>}
      {error && <p role="status" className="text-sm text-muted">{text.weatherError}</p>}
      {!loading && !error && (
        <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-3">
          {(data ?? []).map((d) => (
            <li key={d.date} className="rounded-md bg-mist p-3 text-sm">
              <span className="block text-xs text-muted">{day(d.date, { weekday: 'short', day: 'numeric' })}</span>
              <span className="block font-semibold">{d.summary}</span>
              <span className="block">{Math.round(d.tempMin)}–{Math.round(d.tempMax)} °C</span>
              {d.rainProbability !== null && <span className="block text-xs text-muted">{text.rain(d.rainProbability)}</span>}
            </li>
          ))}
        </ul>
      )}
    </AdminCard>
  )
}

/** Indicadores del Inicio: tipo de cambio para todas las empresas y clima para las de turismo. */
export default function PanelIndicators({ tourism }: { tourism: boolean }) {
  return (
    <div className={`grid gap-6 ${tourism ? 'xl:grid-cols-2' : ''}`}>
      <ExchangeCard />
      {tourism && <WeatherCard />}
    </div>
  )
}
