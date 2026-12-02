import Button from '../ui/Button'
import { whatsappUrl } from '../../config/site'
import { panelExtras } from '../../content/es'

const { agents: text } = panelExtras

/**
 * Explica la relación entre el módulo de agentes y las licencias cuando la empresa no tiene ninguna:
 * con el módulo activo hay que pedir a BVA que active agentes; sin él, se ofrece pedirlo.
 */
export default function PanelAgentNotice({ moduleOn, company }: { moduleOn: boolean; company: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-blue bg-[rgba(47,91,255,0.06)] p-4 text-sm">
      <p className="min-w-0 flex-1 basis-72">{moduleOn ? text.moduleNoLicenses : text.noModule}</p>
      <Button href={whatsappUrl(text.contactMessage(company))}>{text.contact} ↗</Button>
    </div>
  )
}
