import Button from '../ui/Button'
import { PATHS } from '../../routing/paths'
import { hero } from '../../content/es'

/** Texto de la portada: titular en dos líneas, lead y botones. Entrada escalonada al cargar. */
export default function HeroCopy() {
  const [first, middle, accent] = hero.title
  return (
    <div className="relative z-[1] col-[1/span_7] max-[960px]:col-[1/-1]">
      <h1
        id="hero-title"
        className="text-[clamp(3rem,7.4vw,6.25rem)] leading-[0.98] tracking-[-0.045em] max-[520px]:text-[clamp(2.6rem,13vw,3.4rem)]"
      >
        <span className="block animate-[rise_700ms_var(--ease-brand)_both]">{first}</span>
        <span className="block animate-[rise_700ms_var(--ease-brand)_80ms_both]">
          {middle} <span className="text-accent">{accent}</span>
        </span>
      </h1>
      <p className="mt-8 max-w-[34rem] animate-[rise_700ms_var(--ease-brand)_200ms_both] text-[clamp(1.0625rem,1.4vw,1.25rem)] leading-[1.55] text-muted-on-dark max-[520px]:mt-6 max-[520px]:text-base">
        {hero.lead}
      </p>
      <div className="mt-12 flex animate-[rise_700ms_var(--ease-brand)_300ms_both] flex-wrap gap-3 max-[520px]:mt-8 max-[520px]:[&>*]:flex-[1_1_100%]">
        <Button to={PATHS.contact}>{hero.primaryCta}</Button>
        <Button to={PATHS.services} variant="secondary" onDark>
          {hero.secondaryCta}
        </Button>
      </div>
    </div>
  )
}
