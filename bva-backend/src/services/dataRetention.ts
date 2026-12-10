/**
 * Datos que BVA conserva tras dar de baja una cuenta (RF-08, Ley 8968 y normativa tributaria).
 * Se muestran al usuario en la respuesta y en el correo de aviso.
 */
export const RETAINED_AFTER_DELETION: readonly string[] = [
  'La bitácora de auditoría de las acciones hechas con la cuenta (con la IP de cada acción, sin contraseña ni datos de contacto), para la trazabilidad y seguridad de la plataforma.',
  'Lo que la empresa registró con su trabajo: mensajes de WhatsApp enviados a sus clientes y resultados de los agentes de IA. Pertenecen a la empresa, que decide cuándo eliminarlos; lo que usted escribió al pedir cada ejecución se borró.',
  'La constancia de los términos y la política de privacidad que aceptó (versión, fecha e IP), como prueba del consentimiento.',
  'Los comprobantes, facturas y movimientos contables registrados por la empresa, durante el plazo que exige la normativa tributaria de Costa Rica.',
]

export const DELETION_NOTICE_SUBJECT: Record<'completed' | 'rejected', string> = {
  completed: 'Su cuenta de BVA fue dada de baja',
  rejected: 'Su solicitud de baja en BVA fue rechazada',
}

/** Texto del correo que avisa al usuario cómo terminó su solicitud de baja. */
export function deletionNoticeText(status: 'completed' | 'rejected', fullName: string, tenantName: string): string {
  const lines =
    status === 'completed'
      ? [
          `Hola, ${fullName}:`,
          '',
          `Completamos la baja de su cuenta en ${tenantName}. Sus datos personales (nombre y correo) se anonimizaron y ya no puede ingresar.`,
          '',
          'Por obligación legal conservamos únicamente:',
          ...RETAINED_AFTER_DELETION.map((item) => `- ${item}`),
        ]
      : [
          `Hola, ${fullName}:`,
          '',
          `Revisamos su solicitud de baja en ${tenantName} y no fue posible completarla. Su cuenta sigue activa.`,
          'Si tiene dudas, responda a este correo o comuníquese con el administrador de su empresa.',
        ]
  return [...lines, '', 'BVA Business Solutions'].join('\n')
}
