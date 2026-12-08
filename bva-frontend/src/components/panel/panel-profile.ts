import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { ProfileConsents } from './profile-consents'
import { ProfileNameCard } from './profile-name-card'
import { ProfilePasswordCard } from './profile-password-card'
import type { TenantUser } from '../../services/tenantPanelService'

/** Mi perfil: nombre, contraseña y consentimientos del propio usuario. */
@Component({
  selector: 'bva-panel-profile',
  imports: [ProfileConsents, ProfileNameCard, ProfilePasswordCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    <bva-profile-name-card [user]="user()" (saved)="userChange.emit($event)" />
    <bva-profile-password-card [email]="user().email" />
    <bva-profile-consents />
  `,
})
export class PanelProfile {
  readonly user = input.required<TenantUser>()
  readonly userChange = output<TenantUser>()
}
