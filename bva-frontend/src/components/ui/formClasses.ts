/**
 * Estilo común de los campos de formulario (input, textarea). El error se marca con aria-invalid.
 * Las clases dark: solo actúan dentro de un panel en modo oscuro (data-panel-theme).
 */
export const FIELD_INPUT_CLASS =
  'min-h-12 w-full rounded-sm border border-[#a1a1aa] bg-white px-4 py-3 text-ink transition-colors duration-[160ms] ease-brand hover:border-ink focus-visible:border-blue focus-visible:outline-2 focus-visible:outline-blue focus-visible:outline-offset-1 aria-[invalid=true]:border-error dark:border-edge dark:bg-subtle dark:text-fg dark:hover:border-dim'
