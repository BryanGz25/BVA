import { useCallback, useEffect, useRef, useState } from 'react'

/** Copia un texto al portapapeles y marca «copiado» por unos segundos. */
export function useCopy(value: string) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 2500)
    } catch {
      // Sin permiso de portapapeles: el código sigue a la vista para copiarlo a mano.
    }
  }, [value])
  return { copied, copy }
}
