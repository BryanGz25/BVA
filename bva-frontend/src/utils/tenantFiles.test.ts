import { describe, expect, it } from 'vitest'
import { FILE_MAX_BYTES, fileKind, fileProblem, fileRights, formatBytes } from './tenantFiles'
import { tabsFor } from './tenantPanel'

describe('archivos de la empresa', () => {
  it('revisa tamaño y tipo antes de subir', () => {
    expect(fileProblem('factura.pdf', 1000)).toBeNull()
    expect(fileProblem('FOTO.JPEG', 1000)).toBeNull()
    expect(fileProblem('factura.xml', 1000)).toBeNull()
    expect(fileProblem('vacio.pdf', 0)).toBe('empty')
    expect(fileProblem('grande.pdf', FILE_MAX_BYTES + 1)).toBe('tooBig')
    expect(fileProblem('virus.exe', 1000)).toBe('type')
    expect(fileProblem('sin-extension', 1000)).toBe('type')
  })

  it('muestra tamaños y tipos legibles', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(850 * 1024)).toBe('850 KB')
    expect(formatBytes(1.5 * 1024 * 1024)).toBe('1,5 MB')
    expect(fileKind('application/pdf')).toBe('PDF')
    expect(fileKind('image/jpeg')).toBe('JPG')
    expect(fileKind('application/xml')).toBe('XML')
  })

  it('cada rol tiene los mismos permisos que la API', () => {
    expect(fileRights('owner')).toEqual({ upload: true, download: true, remove: true })
    expect(fileRights('admin')).toEqual({ upload: true, download: true, remove: true })
    expect(fileRights('agent')).toEqual({ upload: true, download: true, remove: false })
    expect(fileRights('viewer')).toEqual({ upload: false, download: false, remove: false })
  })

  it('la pestaña aparece solo con el módulo de agentes de IA', () => {
    expect(tabsFor('owner')).not.toContain('archivos')
    expect(tabsFor('owner', ['crm'])).not.toContain('archivos')
    for (const role of ['owner', 'admin', 'agent', 'viewer'] as const) {
      expect(tabsFor(role, ['ai_agents'])).toContain('archivos')
    }
  })
})
