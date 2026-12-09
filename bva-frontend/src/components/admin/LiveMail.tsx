import AdminCard from './AdminCard'
import MailAudience from './MailAudience'
import MailComposer from './MailComposer'
import MailHistory from './MailHistory'
import { useAdminMail } from '../../hooks/useAdminMail'
import { adminLive } from '../../content/es'

const { mail: text } = adminLive

/** Correos de BVA a los socios y equipos de las empresas: redactar, filtrar, enviar y ver el historial. */
export default function LiveMail({ initial }: { initial?: string }) {
  const mail = useAdminMail(initial)
  return (
    <div className="grid gap-6">
      <AdminCard title={text.title} lead={text.lead}>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <MailComposer mail={mail} />
          <MailAudience mail={mail} />
        </div>
      </AdminCard>
      <MailHistory history={mail.history} />
    </div>
  )
}
