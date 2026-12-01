/** Clases compartidas por los componentes de los módulos del panel. */
export const SMALL_BUTTON =
  'min-h-10 cursor-pointer rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink transition-colors duration-[160ms] hover:border-ink disabled:cursor-progress disabled:opacity-50'

export const PRIMARY_BUTTON =
  'min-h-10 cursor-pointer rounded-md border border-ink bg-ink px-3 text-sm font-semibold text-white transition-colors duration-[160ms] hover:bg-ink-soft disabled:cursor-progress disabled:opacity-50'

export const BADGE_TONE: Record<'ok' | 'info' | 'warn' | 'off', string> = {
  ok: 'bg-teal-50 text-success',
  info: 'bg-blue/10 text-blue-strong',
  warn: 'bg-amber-50 text-amber-800',
  off: 'bg-mist text-muted',
}
