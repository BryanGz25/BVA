/**
 * Roles de la plataforma y su equivalencia con la matriz de permisos
 * (docs/anteproyecto/matriz_permisos.json y docs/roles_y_permisos.md). Es solo informativo:
 * quien manda son los middlewares de cada ruta.
 */
export const MATRIX_ROLES = Object.freeze([
  { code: 'SA', name: 'Superadmin BVA', scope: 'Plataforma', roles: ['super_admin'] },
  { code: 'AD', name: 'Administrador', scope: 'Su empresa', roles: ['owner', 'admin'] },
  { code: 'CO', name: 'Colaborador', scope: 'Su empresa y su área', roles: ['agent'] },
  { code: 'CL', name: 'Cliente (usuario final)', scope: 'Propio', roles: [] },
  { code: 'AU', name: 'Auditor', scope: 'Lectura de gobernanza', roles: ['viewer'] },
] as const)

type Role = 'owner' | 'admin' | 'agent' | 'viewer'

/** Qué puede hacer cada rol de empresa, por recurso (resumen de lo que aplica el servidor). */
export const PERMISSIONS: readonly ({ resource: string; label: string } & Record<Role, string>)[] = Object.freeze([
  { resource: 'users', label: 'Usuarios de la empresa', owner: 'ver, crear, editar, desactivar', admin: 'ver, crear, editar, desactivar (no dueños)', agent: '', viewer: 'ver' },
  { resource: 'roles', label: 'Roles y permisos', owner: 'ver, asignar', admin: 'ver, asignar', agent: '', viewer: 'ver' },
  { resource: 'branding', label: 'Marca de la empresa', owner: 'ver, editar', admin: 'ver, editar', agent: '', viewer: '' },
  { resource: 'subscriptions', label: 'Plan y pagos', owner: 'ver', admin: 'ver', agent: '', viewer: '' },
  { resource: 'consents', label: 'Consentimientos y bajas', owner: 'ver', admin: 'ver', agent: '', viewer: 'ver' },
  { resource: 'requests', label: 'Solicitudes de clientes', owner: 'ver, atender', admin: 'ver, atender', agent: 'ver, atender', viewer: '' },
  { resource: 'agents', label: 'Agentes de IA', owner: 'ejecutar, aprobar, tokens', admin: 'ejecutar, aprobar, tokens', agent: 'ejecutar (su área)', viewer: 'ver bitácora sin salidas' },
  { resource: 'modules', label: 'Módulos operativos (CRM, agenda, turismo, comercio)', owner: 'ver, crear, editar, eliminar', admin: 'ver, crear, editar, eliminar', agent: 'ver, crear, editar', viewer: 'ver sin datos personales' },
  { resource: 'social_posts', label: 'Redes sociales', owner: 'ver, crear, editar, aprobar, eliminar', admin: 'ver, crear, editar, aprobar, eliminar', agent: 'crear y editar los propios, enviar a aprobación', viewer: '' },
  { resource: 'files', label: 'Archivos y facturas', owner: 'ver, subir, eliminar', admin: 'ver, subir, eliminar', agent: 'ver, subir', viewer: 'ver la lista' },
])
