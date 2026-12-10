import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import LineChart from './LineChart'
import ShareBar from './ShareBar'
import DonutChart from './DonutChart'
import { tenantCharts } from '../../hooks/useTenantStats'
import type { TenantStats } from '../../services/crmService'

describe('LineChart', () => {
  const props = {
    title: 'Altas y bajas',
    labels: ['2026-01', '2026-02', '2026-03'],
    series: [
      { id: 'a', name: 'Altas', values: [2, 5, 1] },
      { id: 'b', name: 'Bajas', values: [0, 1, 3] },
    ],
    xLabel: 'Mes',
  }

  it('da los datos en una tabla para lectores de pantalla', () => {
    render(<LineChart {...props} />)
    const table = screen.getByRole('table', { name: 'Altas y bajas' })
    expect(within(table).getAllByRole('row')).toHaveLength(4)
    expect(within(table).getByRole('columnheader', { name: 'Bajas' })).toBeInTheDocument()
  })

  it('con las flechas muestra la cifra del punto elegido', () => {
    const { container } = render(<LineChart {...props} />)
    const plot = screen.getByRole('img', { name: 'Altas y bajas' })
    fireEvent.keyDown(plot, { key: 'End' })
    const tip = container.querySelector('.z-10')!
    expect(tip.textContent).toContain('2026-03')
    expect(tip.textContent).toContain('3')
    fireEvent.keyDown(plot, { key: 'ArrowLeft' })
    expect(container.querySelector('.z-10')!.textContent).toContain('2026-02')
  })

  it('sin datos muestra el aviso', () => {
    render(<LineChart {...props} series={[{ id: 'a', name: 'Altas', values: [0, 0, 0] }]} empty="Nada todavía" />)
    expect(screen.getByText('Nada todavía')).toBeInTheDocument()
  })
})

describe('ShareBar', () => {
  it('cada parte dice su cifra y su porcentaje', () => {
    render(<ShareBar title="Por estado" empty="—" items={[{ id: 'a', label: 'Activas', value: 3, tone: 'good' }, { id: 'b', label: 'Atrasadas', value: 1, tone: 'bad' }]} />)
    const list = within(screen.getByRole('region', { name: 'Por estado' })).getByRole('list')
    expect(list.textContent).toContain('75 %')
    expect(list.textContent).toContain('25 %')
  })

  it('con total 0 muestra el aviso', () => {
    render(<ShareBar title="Por estado" empty="Sin datos" items={[{ id: 'a', label: 'Activas', value: 0 }]} />)
    expect(screen.getByText('Sin datos')).toBeInTheDocument()
  })
})

describe('tenantCharts', () => {
  const base: TenantStats = { date: '2026-12-09', requests: { weeks: [] } }

  it('solo arma las gráficas de lo que el servidor envía', () => {
    expect(tenantCharts(base)).toEqual({ lines: [], shares: [] })
    const charts = tenantCharts({
      ...base,
      requests: { weeks: [], byStatus: { new: 2, won: 1, lost: 0 } },
      visits: { byDay: [{ day: '2026-12-08', value: 4 }, { day: '2026-12-09', value: 6 }] },
      commerce: { monthSales: '0', monthOrders: 0, lowStock: 0, salesByDay: [{ day: '2026-12-09', value: 1500 }] },
    })
    expect(charts.lines.map((c) => c.id)).toEqual(['visits', 'sales'])
    expect(charts.lines[1]!.money).toBe(true)
    expect(charts.lines[0]!.series[0]!.values).toEqual([4, 6])
    expect(charts.shares[0]!.items.map((i) => i.tone)).toEqual([undefined, 'good', 'bad'])
  })
})

describe('DonutChart', () => {
  const items = [
    { id: 'a', label: 'Activas', value: 6, tone: 'good' as const },
    { id: 'b', label: 'En prueba', value: 2 },
    { id: 'c', label: 'Canceladas', value: 0, tone: 'bad' as const },
  ]

  it('muestra el total en el centro y cifra y porcentaje de cada parte', () => {
    render(<DonutChart title="Empresas por estado" unit="empresas" items={items} empty="—" />)
    const plot = screen.getByRole('img', { name: /Empresas por estado: Activas 6 \(75 %\)/ })
    expect(plot.textContent).toContain('8')
    expect(plot.textContent).toContain('empresas')
    const list = within(screen.getByRole('region', { name: 'Empresas por estado' })).getByRole('list')
    expect(list.textContent).toContain('25 %')
    // Las partes vacías no se dibujan.
    expect(plot.querySelectorAll('circle')).toHaveLength(3)
  })

  it('con las flechas el centro dice la parte elegida', () => {
    render(<DonutChart title="Empresas por estado" unit="empresas" items={items} empty="—" />)
    const plot = screen.getByRole('img', { name: /Empresas por estado/ })
    fireEvent.keyDown(plot, { key: 'Home' })
    expect(plot.textContent).toContain('Activas · 75 %')
  })

  it('con total 0 muestra el aviso', () => {
    render(<DonutChart title="X" unit="u" items={[{ id: 'a', label: 'A', value: 0 }]} empty="Sin datos" />)
    expect(screen.getByText('Sin datos')).toBeInTheDocument()
  })
})
