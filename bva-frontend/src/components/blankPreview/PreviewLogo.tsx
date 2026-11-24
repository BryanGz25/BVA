import { memo } from 'react'
import { initials } from '../../utils/blankPreview'
import type { LogoShape } from '../../utils/blankPreview'

type PreviewLogoProps = {
  name: string
  url: string | null
  shape: LogoShape
  size: number
}

/**
 * Logo del negocio en la vista previa: la imagen subida o, sin ella, las iniciales
 * sobre el color de marca (variables --pv-accent y --pv-on-accent del contenedor).
 */
function PreviewLogoBase({ name, url, shape, size }: PreviewLogoProps) {
  const radius = shape === 'circle' ? 'rounded-full' : 'rounded-[22%]'
  const box = { width: size, height: size, fontSize: Math.round(size * 0.38) }
  if (url) {
    return (
      <img
        src={url}
        alt=""
        style={box}
        className={`shrink-0 border border-[rgba(0,0,0,0.08)] bg-white object-contain ${radius}`}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      style={box}
      className={`grid shrink-0 place-items-center bg-(--pv-accent,#2f5bff) font-bold leading-none text-(--pv-on-accent,#fff) transition-colors duration-[520ms] ease-brand ${radius}`}
    >
      {initials(name)}
    </span>
  )
}

const PreviewLogo = memo(PreviewLogoBase)
export default PreviewLogo
