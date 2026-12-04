import { expect, it } from 'vitest'
import { invoiceDay, invoiceTotal } from './receivedInvoices'

it('muestra el total en la moneda de la factura', () => {
  expect(invoiceTotal('1250.5', 'CRC', '—')).toMatch(/1\s?250,5/)
  // En es-CR, Intl escribe los dólares como «USD 99,00».
  expect(invoiceTotal('99', 'USD', '—')).toMatch(/USD\s?99,00/)
})

it('sin monto, con monto inválido o moneda desconocida no se rompe', () => {
  expect(invoiceTotal(null, 'CRC', 'Sin dato')).toBe('Sin dato')
  expect(invoiceTotal('abc', 'CRC', 'Sin dato')).toBe('Sin dato')
  expect(invoiceTotal('10', 'ZZ1', '—')).toBe('10 ZZ1')
})

it('la fecha del documento se ve como día en Costa Rica', () => {
  expect(invoiceDay('2026-12-02T08:00:00-06:00', '—')).toMatch(/2 dic.* 2026/)
  expect(invoiceDay(null, 'Sin dato')).toBe('Sin dato')
  expect(invoiceDay('no es fecha', '—')).toBe('no es fecha')
})
