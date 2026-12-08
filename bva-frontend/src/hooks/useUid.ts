let counter = 0

/** Identificador único y estable para enlazar etiquetas y controles (equivale a useId). */
export const useUid = (prefix = 'bva') => `${prefix}-${++counter}`
