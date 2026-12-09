import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'

const totp = await import('../src/utils/totp.js')
const { hashRecoveryCode, isRecoveryCodeShape, newRecoveryCode } = await import('../src/utils/recoveryCodes.js')
const { openSecret, sealSecret } = await import('../src/utils/secretBox.js')

// Vectores del RFC 6238 (SHA-1). La semilla es «12345678901234567890» en ASCII, en base32:
const RFC_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'

test('TOTP: coincide con los vectores del RFC 6238 (SHA-1, 6 dígitos)', () => {
  // Cada caso: segundos Unix → código de 8 dígitos del RFC, en 6 dígitos (los últimos 6).
  const vectors: [number, string][] = [
    [59, '287082'],
    [1111111109, '081804'],
    [1111111111, '050471'],
    [1234567890, '005924'],
    [2000000000, '279037'],
  ]
  for (const [seconds, expected] of vectors) {
    assert.equal(totp.codeForStep(RFC_SECRET, totp.stepAt(seconds * 1000)), expected, `t=${seconds}`)
  }
})

test('TOTP: acepta el paso actual y uno de desfase, rechaza lo demás', () => {
  const now = 1111111109 * 1000
  const step = totp.stepAt(now)
  const code = (s: number) => totp.codeForStep(RFC_SECRET, s)
  assert.equal(totp.matchTotp(RFC_SECRET, code(step), { now }), step)
  assert.equal(totp.matchTotp(RFC_SECRET, code(step - 1), { now }), step - 1)
  assert.equal(totp.matchTotp(RFC_SECRET, code(step + 1), { now }), step + 1)
  assert.equal(totp.matchTotp(RFC_SECRET, code(step - 2), { now }), null)
  assert.equal(totp.matchTotp(RFC_SECRET, code(step + 2), { now }), null)
  // Un código distinto del vigente nunca coincide (aunque tenga la forma correcta).
  const other = code(step) === '000000' ? '111111' : '000000'
  assert.equal(totp.matchTotp(RFC_SECRET, other, { now }), null)
})

test('TOTP: un código ya usado no vale otra vez (lastStep)', () => {
  const now = 1111111109 * 1000
  const step = totp.stepAt(now)
  const code = totp.codeForStep(RFC_SECRET, step)
  assert.equal(totp.matchTotp(RFC_SECRET, code, { now, lastStep: step }), null)
  assert.equal(totp.matchTotp(RFC_SECRET, code, { now, lastStep: step - 1 }), step)
})

test('TOTP: solo acepta exactamente 6 dígitos', () => {
  const now = 59_000
  for (const bad of ['', '12345', '1234567', 'abcdef', '28 7082', '-87082']) {
    assert.equal(totp.matchTotp(RFC_SECRET, bad, { now }), null, bad)
  }
})

test('base32: ida y vuelta, y rechaza caracteres que no existen', () => {
  const bytes = Buffer.from('hola, mundo: prueba de base32 con más bytes')
  assert.deepEqual(totp.base32Decode(totp.base32Encode(bytes)), bytes)
  assert.equal(totp.base32Encode(Buffer.from('12345678901234567890')), RFC_SECRET)
  assert.throws(() => totp.base32Decode('ABC1'), /no válido/)
})

test('secreto nuevo: 160 bits, distinto cada vez', () => {
  const a = totp.newTotpSecret()
  const b = totp.newTotpSecret()
  assert.equal(a.length, 32)
  assert.notEqual(a, b)
  assert.equal(totp.base32Decode(a).length, 20)
})

test('URI otpauth: lleva el secreto, emisor, algoritmo, dígitos y paso', () => {
  const uri = totp.otpauthUri(RFC_SECRET, 'root@bva.cr', 'BVA Business Solutions')
  assert.match(uri, /^otpauth:\/\/totp\/BVA%20Business%20Solutions:root%40bva\.cr\?/)
  const params = new URL(uri.replace('otpauth://', 'https://')).searchParams
  assert.equal(params.get('secret'), RFC_SECRET)
  assert.equal(params.get('algorithm'), 'SHA1')
  assert.equal(params.get('digits'), '6')
  assert.equal(params.get('period'), '30')
})

test('secreto cifrado: se descifra igual, y una alteración se detecta', () => {
  const sealed = sealSecret(RFC_SECRET)
  assert.notEqual(sealed.includes(RFC_SECRET), true)
  assert.equal(openSecret(sealed), RFC_SECRET)
  const [v, iv, tag, body] = sealed.split('.')
  const flipped = Buffer.from(body!, 'base64url')
  flipped[0] = flipped[0]! ^ 1
  assert.throws(() => openSecret([v, iv, tag, flipped.toString('base64url')].join('.')))
  assert.throws(() => openSecret('v9.x.y.z'), /no válido/)
})

test('códigos de recuperación: forma, sin caracteres confusos, y el hash ignora guion y mayúsculas', () => {
  const codes = Array.from({ length: 50 }, newRecoveryCode)
  for (const code of codes) {
    assert.match(code, /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}$/)
    assert.equal(isRecoveryCodeShape(code), true)
  }
  assert.equal(new Set(codes).size, codes.length)
  assert.equal(hashRecoveryCode('abcd-2345'), hashRecoveryCode('ABCD2345'))
  assert.equal(isRecoveryCodeShape('123456'), false)
})
