import Logo from '../components/brand/Logo'
import Button from '../components/ui/Button'
import { usePageMeta } from '../hooks/usePageMeta'
import { PATHS } from '../routing/paths'
import { pages } from '../content/es'

const text = pages.notFound

export default function NotFoundPage() {
  usePageMeta({ title: text.title, noindex: true })
  return (
    <section
      className="flex min-h-svh items-center bg-[rgba(10,10,11,0.5)] pt-[calc(var(--spacing-header)+4rem)] pb-24 text-white"
      aria-labelledby="notfound-title"
    >
      <div className="page-container flex animate-[rise_600ms_var(--ease-brand)_both] flex-col items-center gap-4 text-center">
        <Logo size={96} tone="light" />
        <p className="font-display text-[clamp(3rem,10vw,6rem)] leading-none font-extrabold tracking-[-0.05em] text-blue" aria-hidden="true">
          404
        </p>
        <h1 id="notfound-title" className="text-title-lg">
          {text.heading}
        </h1>
        <p className="max-w-[34rem] text-[1.0625rem] text-muted-on-dark">{text.text}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Button to={PATHS.home}>{text.home}</Button>
          <Button to={PATHS.contact} variant="secondary" onDark>
            {text.contact}
          </Button>
        </div>
      </div>
    </section>
  )
}
