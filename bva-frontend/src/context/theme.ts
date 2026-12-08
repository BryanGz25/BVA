import { Injectable } from '@angular/core'
import { useTenantTheme } from '../hooks/useTenantTheme'
import { DEFAULT_TENANT_SLUG } from '../config/tenants'

/**
 * Motor de marca blanca: carga la marca del cliente y la aplica como color de acento.
 * El modo oscuro de BVA es fijo; el cliente solo cambia botones, bordes y textos destacados.
 * `state()` es { tenant: { slug, name, primaryColor, logoUrl } | null, status }.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly state = useTenantTheme(DEFAULT_TENANT_SLUG)
}
