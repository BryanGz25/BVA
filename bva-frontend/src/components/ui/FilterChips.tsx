type FilterChipsProps<T extends string> = {
  options: readonly { id: T; label: string; count?: number }[]
  value: T
  onChange: (id: T) => void
  label: string
}

/**
 * Botones de filtro en pastillas, con su cantidad opcional. Se usan en el sitio (galería y
 * agentes) y en los paneles; los colores vienen de los tokens del tema (claro u oscuro).
 */
export default function FilterChips<T extends string>({ options, value, onChange, label }: FilterChipsProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`min-h-9 cursor-pointer rounded-full border px-3 text-xs font-semibold transition-colors ${
            value === o.id ? 'border-fg bg-fg text-surface' : 'border-edge bg-surface text-dim hover:text-fg'
          }`}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1.5 opacity-70">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}
