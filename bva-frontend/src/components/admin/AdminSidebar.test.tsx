import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import AdminSidebar from './AdminSidebar'

const TABS = [
  { id: 'overview', label: 'Resumen', group: 'Inicio' },
  { id: 'tenants', label: 'Empresas', group: 'Clientes' },
  { id: 'requests', label: 'Solicitudes', group: 'Clientes' },
  { id: 'payments', label: 'Pagos', group: 'Cobros' },
] as const

describe('AdminSidebar', () => {
  it('abre todos los grupos completos y cada uno se puede cerrar y volver a abrir', () => {
    const onSelect = vi.fn()
    render(<AdminSidebar tabs={TABS} active="overview" onSelect={onSelect} label="Secciones del panel" />)
    expect(screen.getByRole('button', { name: 'Empresas' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pagos' })).toBeInTheDocument()

    const clientes = screen.getByRole('button', { name: 'Grupo Clientes, 2 secciones' })
    expect(clientes).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(clientes)
    expect(clientes).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: 'Empresas' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pagos' })).toBeInTheDocument()

    fireEvent.click(clientes)
    fireEvent.click(screen.getByRole('button', { name: 'Empresas' }))
    expect(onSelect).toHaveBeenCalledWith('tenants')
  })

  it('en celular un botón despliega todas las secciones sin deslizar', () => {
    render(<AdminSidebar tabs={TABS} active="payments" onSelect={() => {}} label="Secciones del panel" />)
    const toggle = screen.getByRole('button', { name: /Pagos.*Secciones/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('button', { name: 'Solicitudes' })).toHaveLength(2)
  })
})
