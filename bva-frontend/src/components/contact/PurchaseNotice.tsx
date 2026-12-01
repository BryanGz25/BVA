import { Link } from 'react-router-dom'
import { PATHS } from '../../routing/paths'
import { contact } from '../../content/es'
import type { Offering } from '../../services/contactService'

const { purchase: text } = contact
const BACK_TO: Record<Offering, string> = { white_page: PATHS.blankPreview, modular: PATHS.modularPlan, custom: PATHS.customIdea, agents: PATHS.agents }

/**
 * Aviso arriba del formulario cuando la persona viene de armar una página: qué está pidiendo,
 * qué falta y cómo volver a su página o plan (que sigue guardado en el navegador).
 */
export default function PurchaseNotice({ offering }: { offering: Offering }) {
  return (
    <div className="flex flex-col gap-2 rounded-md border border-[rgba(47,91,255,0.3)] bg-[rgba(47,91,255,0.06)] p-4">
      <span className="text-[0.75rem] font-semibold tracking-[0.12em] text-blue-strong uppercase">{text.eyebrow}</span>
      <p className="font-display text-[1.15rem] font-bold">{text.title(text.offerings[offering])}</p>
      <p className="text-[0.9rem] leading-snug text-muted">{text.text}</p>
      <Link to={BACK_TO[offering]} className="w-fit text-[0.875rem] font-semibold text-blue-strong underline-offset-[3px]">
        ← {text.back[offering]}
      </Link>
    </div>
  )
}
