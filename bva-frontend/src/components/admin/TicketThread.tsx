import { formatMoment } from './LiveUi'

export type ThreadMessage = {
  id: string
  body: string
  createdAt: string
  /** Quién lo escribió, ya listo para mostrar. */
  who: string
  /** end: el lado propio (BVA en su panel, la empresa en el suyo). */
  side: 'start' | 'end'
  /** Etiqueta extra, p. ej. «Nota interna». */
  tag?: string
}

/** Conversación de un ticket como burbujas (lo usan el panel de BVA y el de la empresa). */
export default function TicketThread({ messages }: { messages: readonly ThreadMessage[] }) {
  return (
    <ol className="m-0 grid list-none gap-3 p-0">
      {messages.map((m) => (
        <li key={m.id} className={`flex ${m.side === 'end' ? 'justify-end' : 'justify-start'}`}>
          <div
            className={`grid max-w-[min(42rem,100%)] gap-1 rounded-xl border px-4 py-3 text-sm ${
              m.tag ? 'border-dashed border-amber-500/60 bg-amber-500/10' : m.side === 'end' ? 'border-blue/30 bg-blue/8' : 'border-edge bg-subtle'
            }`}
          >
            <span className="flex flex-wrap items-center gap-2 text-xs text-dim">
              <span className="font-semibold text-fg">{m.who}</span>
              <span>{formatMoment(m.createdAt)}</span>
              {m.tag && <span className="font-semibold text-amber-700 dark:text-amber-300">{m.tag}</span>}
            </span>
            <p className="m-0 whitespace-pre-wrap wrap-break-word">{m.body}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
