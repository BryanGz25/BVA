import type { ReactNode } from 'react'

type Tone = 'neutral' | 'ok' | 'error'

const TONE_CLASS: Record<Tone, string> = {
  neutral: 'text-muted',
  ok: 'text-success',
  error: 'text-error',
}

/** Mensaje de estado de un formulario, anunciado en vivo a lectores de pantalla. */
export default function StatusMessage({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <p
      className={`min-w-0 flex-[1_1_220px] text-[0.925rem] ${TONE_CLASS[tone]}`}
      role="status"
      aria-live="polite"
    >
      {children}
    </p>
  )
}
