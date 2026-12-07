import { test } from 'node:test'
import assert from 'node:assert/strict'
import { escapeHtml, plainTextHtml, renderMail } from '../src/services/mailTemplates.js'

test('formato de correo: marco de BVA, datos escapados y versión en texto', () => {
  const { html, text } = renderMail({
    title: 'Nuevo pedido',
    greeting: 'Hola, <b>Ana</b>:',
    paragraphs: ['Entró un pedido.'],
    details: [['Cliente', 'Ana'], ['Notas', ''], ['Cantidad', 12], ['Teléfono', null]],
    action: { label: 'Ver pedido', url: 'https://bva.cr/panel' },
  })
  assert.match(html, /^<!doctype html>/)
  assert.match(html, /#0A0A0B/)
  assert.match(html, /#2F5BFF/)
  assert.match(html, /Hola, &lt;b&gt;Ana&lt;\/b&gt;:/)
  assert.doesNotMatch(html, /<b>Ana/)
  assert.match(html, /href="https:\/\/bva\.cr\/panel"/)
  assert.doesNotMatch(html, /Notas|Teléfono/, 'las filas vacías no se muestran')
  assert.match(text, /Cliente: Ana\nCantidad: 12/)
  assert.match(text, /Ver pedido: https:\/\/bva\.cr\/panel/)
  assert.match(text, /BVA Business Solutions$/)
})

test('formato de correo: solo enlaces e imágenes seguros', () => {
  const unsafe = renderMail({ title: 'x', paragraphs: [], imageUrl: 'http://inseguro.cr/a.png', action: { label: 'Abrir', url: 'javascript:alert(1)' } })
  assert.doesNotMatch(unsafe.html, /<img|javascript:|<a /)
  const safe = renderMail({ title: 'x', paragraphs: [], imageUrl: 'https://cdn.bva.cr/gorra.png' })
  assert.match(safe.html, /<img src="https:\/\/cdn\.bva\.cr\/gorra\.png"/)
  assert.equal(escapeHtml(`"'&`), '&quot;&#39;&amp;')
})

test('los correos de texto plano salen con el mismo formato', () => {
  const html = plainTextHtml('Restablecer', 'Hola, Ana:\n\nAbra este enlace:\n\nhttps://bva.cr/restablecer?token=abc\n\n- uno\n- dos <x>')
  assert.match(html, /<h1[^>]*>Restablecer<\/h1>/)
  assert.match(html, /href="https:\/\/bva\.cr\/restablecer\?token=abc"/)
  assert.match(html, /<li[^>]*>dos &lt;x&gt;<\/li>/)
})

test('los montos de los correos se ven como en el sitio', async () => {
  process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
  const { formatMoney } = await import('../src/services/orderMails.js')
  assert.equal(formatMoney(24_000, 'CRC'), '₡24 000')
  assert.equal(formatMoney(6783.39, 'CRC'), '₡6 783,39')
  assert.equal(formatMoney(1234567.5, 'USD'), '$1 234 567,50')
})
