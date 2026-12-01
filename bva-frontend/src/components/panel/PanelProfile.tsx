import ProfileConsents from './ProfileConsents'
import ProfileNameCard from './ProfileNameCard'
import ProfilePasswordCard from './ProfilePasswordCard'
import type { TenantUser } from '../../services/tenantPanelService'

/** Mi perfil: nombre, contraseña y consentimientos del propio usuario. */
export default function PanelProfile({ user, onUserChange }: { user: TenantUser; onUserChange: (user: TenantUser) => void }) {
  return (
    <div className="grid gap-6">
      <ProfileNameCard user={user} onSaved={onUserChange} />
      <ProfilePasswordCard email={user.email} />
      <ProfileConsents />
    </div>
  )
}
