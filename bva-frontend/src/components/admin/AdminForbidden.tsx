import Button from '../ui/Button'
import { PATHS } from '../../routing/paths'
import { adminLive } from '../../content/es'

const { forbidden: text } = adminLive

/** Una sesión de empresa entró a /admin: se explica y se ofrece volver a su panel. */
export default function AdminForbidden() {
  return (
    <section className="bg-ink pt-[calc(var(--spacing-header)+2.5rem)] pb-20 text-white" aria-labelledby="forbidden-title">
      <div className="page-container flex max-w-xl flex-col items-start gap-4">
        <h1 id="forbidden-title" className="font-display text-3xl font-semibold">{text.title}</h1>
        <p className="text-muted-on-dark">{text.text}</p>
        <div className="flex flex-wrap gap-3">
          <Button to={PATHS.panel}>{text.toPanel}</Button>
          <Button to={PATHS.login} variant="secondary" onDark>{text.other}</Button>
        </div>
      </div>
    </section>
  )
}
