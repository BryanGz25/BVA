import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { useExchangeRate, useSpotWeather } from '../../hooks/usePanelIndicators'
import { panelExtras } from '../../content/es'

const text = panelExtras.indicators
const COLONES = new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', minimumFractionDigits: 2 })
/** La fecha llega como AAAA-MM-DD (o con hora): se formatea en UTC para no correr el día. */
const day = (value: string, options: Intl.DateTimeFormatOptions) => {
  const date = new Date(`${value.slice(0, 10)}T12:00:00Z`)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('es-CR', { ...options, timeZone: 'UTC' }).format(date)
}

@Component({
  selector: 'bva-exchange-card',
  imports: [AdminCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.fxTitle" [lead]="text.fxLead">
      @if (fx.loading()) {
        <p class="text-sm text-dim">{{ text.loading }}</p>
      }
      @if (fx.error()) {
        <p role="status" class="text-sm text-dim">{{ text.fxError }}</p>
      }
      @if (fx.data(); as data) {
        @if (!fx.error()) {
          <dl class="m-0 grid grid-cols-2 gap-3">
            <div class="rounded-md bg-subtle p-4">
              <dt class="text-sm text-dim">{{ text.buy }}</dt>
              <dd class="m-0 mt-1 font-display text-2xl font-semibold">{{ money(data.buy) }}</dd>
            </div>
            <div class="rounded-md bg-subtle p-4">
              <dt class="text-sm text-dim">{{ text.sell }}</dt>
              <dd class="m-0 mt-1 font-display text-2xl font-semibold">{{ money(data.sell) }}</dd>
            </div>
          </dl>
          <p class="mt-2 text-xs text-dim">{{ text.date(when(data.date)) }}</p>
        }
      }
    </bva-admin-card>
  `,
})
export class ExchangeCard {
  protected readonly text = text
  protected readonly fx = useExchangeRate()
  protected readonly money = (v: number) => COLONES.format(v)
  protected readonly when = (v: string) => day(v, { day: 'numeric', month: 'long' })
}

@Component({
  selector: 'bva-weather-card',
  imports: [AdminCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.weatherTitle" [lead]="text.weatherLead">
      <label class="mb-3 flex items-center gap-2 text-sm font-semibold">
        {{ text.spot }}
        <select [value]="w.spotId()" (change)="w.setSpotId($any($event.target).value)" class="min-h-10 rounded-md border border-edge bg-surface px-3 font-normal">
          @for (s of text.spots; track s.id) {
            <option [value]="s.id" [selected]="s.id === w.spotId()">{{ s.label }}</option>
          }
        </select>
      </label>
      @if (w.loading()) {
        <p class="text-sm text-dim">{{ text.loading }}</p>
      }
      @if (w.error()) {
        <p role="status" class="text-sm text-dim">{{ text.weatherError }}</p>
      }
      @if (!w.loading() && !w.error()) {
        <ul class="m-0 grid list-none gap-2 p-0 sm:grid-cols-3">
          @for (d of w.data() ?? []; track d.date) {
            <li class="rounded-md bg-subtle p-3 text-sm">
              <span class="block text-xs text-dim">{{ when(d.date) }}</span>
              <span class="block font-semibold">{{ d.summary }}</span>
              <span class="block">{{ round(d.tempMin) }}–{{ round(d.tempMax) }} °C</span>
              @if (d.rainProbability !== null) {
                <span class="block text-xs text-dim">{{ text.rain(d.rainProbability) }}</span>
              }
            </li>
          }
        </ul>
      }
    </bva-admin-card>
  `,
})
export class WeatherCard {
  protected readonly text = text
  protected readonly w = useSpotWeather()
  protected readonly round = Math.round
  protected readonly when = (v: string) => day(v, { weekday: 'short', day: 'numeric' })
}

/** Indicadores del Inicio: tipo de cambio para todas las empresas y clima para las de turismo. */
@Component({
  selector: 'bva-panel-indicators',
  imports: [ExchangeCard, WeatherCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': "'grid gap-6 ' + (tourism() ? 'xl:grid-cols-2' : '')" },
  template: `
    <bva-exchange-card />
    @if (tourism()) {
      <bva-weather-card />
    }
  `,
})
export class PanelIndicators {
  readonly tourism = input.required<boolean>()
}
