/** Clases compartidas por los componentes de los módulos del panel. */
export const SMALL_BUTTON =
  'min-h-10 cursor-pointer rounded-md border border-edge bg-surface px-3 text-sm font-semibold text-fg transition-colors duration-[160ms] hover:border-fg disabled:cursor-progress disabled:opacity-50'

export const PRIMARY_BUTTON =
  'min-h-10 cursor-pointer rounded-md border border-accent bg-accent px-3 text-sm font-semibold text-accent-contrast transition-colors duration-[160ms] hover:bg-accent-strong disabled:cursor-progress disabled:opacity-50'

export const BADGE_TONE: Record<'ok' | 'info' | 'warn' | 'off', string> = {
  ok: 'bg-teal-50 text-success dark:bg-teal-500/15 dark:text-teal-300',
  info: 'bg-blue/10 text-blue-strong dark:text-blue-soft',
  warn: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  off: 'bg-subtle text-dim',
}
