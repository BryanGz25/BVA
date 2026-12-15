import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { skipsAdminMfa } from '../src/utils/devAdminLogin.js'

describe('ingreso local del super administrador sin app autenticadora', () => {
  it('solo con la variable, fuera de producción y con la base local', () => {
    assert.equal(skipsAdminMfa({ flag: 'true', isProduction: false, dbHost: '127.0.0.1' }), true)
    assert.equal(skipsAdminMfa({ flag: 'true', isProduction: false, dbHost: undefined }), true)
  })

  it('nunca en producción, con una base remota o sin la variable', () => {
    assert.equal(skipsAdminMfa({ flag: 'true', isProduction: true, dbHost: '127.0.0.1' }), false)
    assert.equal(skipsAdminMfa({ flag: 'true', isProduction: false, dbHost: 'db.railway.internal' }), false)
    assert.equal(skipsAdminMfa({ flag: undefined, isProduction: false, dbHost: '127.0.0.1' }), false)
    assert.equal(skipsAdminMfa({ flag: '1', isProduction: false, dbHost: 'localhost' }), false)
  })
})
