import type { ReactNode } from 'react'

type PanelSegmentProps = { on: boolean; className?: string; children: ReactNode }

/** Una parte del panel en miniatura: apagada se ve gris y tenue; al encenderse parpadea como un neón. */
export default function PanelSegment({ on, className = '', children }: PanelSegmentProps) {
  const state = on ? 'animate-ignite motion-reduce:animate-none' : 'opacity-30 grayscale'
  return <div className={`transition-[opacity,filter] duration-520 ${state} ${className}`}>{children}</div>
}
