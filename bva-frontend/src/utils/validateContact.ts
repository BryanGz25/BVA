const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Campos del formulario de contacto que pueden tener error. */
export type ContactField = 'name' | 'email' | 'whatsapp' | 'message' | 'consent' | 'terms'

export type ContactErrors = Partial<Record<ContactField, string>>

/**
 * Valida el formulario de contacto. El servidor valida de nuevo.
 * `requireTerms`: la persona viene de armar una página (contratación) y debe aceptar los términos.
 * @returns errores por campo; vacío si todo está bien
 */
export function validateContact(
  values: {
    name: string
    email: string
    whatsapp?: string
    message: string
    consent: boolean
    termsAccepted?: boolean
  },
  { requireTerms = false }: { requireTerms?: boolean } = {},
): ContactErrors {
  const errors: ContactErrors = {}
  const name = values.name?.trim() ?? ''
  const email = values.email?.trim() ?? ''
  const message = values.message?.trim() ?? ''
  const whatsapp = values.whatsapp?.trim() ?? ''

  if (name.length < 2) errors.name = 'Escriba su nombre.'
  if (!EMAIL_PATTERN.test(email)) errors.email = 'Escriba un correo válido, por ejemplo nombre@negocio.com.'
  if (whatsapp && !/^[+\d\s-]{8,16}$/.test(whatsapp)) {
    errors.whatsapp = 'Escriba solo números, por ejemplo 8888 8888.'
  }
  if (message.length < 10) errors.message = 'Cuéntenos un poco más (al menos 10 caracteres).'
  if (message.length > 2000) errors.message = 'El mensaje es muy largo (máximo 2000 caracteres).'
  if (!values.consent) errors.consent = 'Necesitamos su autorización para responderle.'
  if (requireTerms && !values.termsAccepted) {
    errors.terms = 'Para contratar, lea y acepte los términos y condiciones.'
  }

  return errors
}
