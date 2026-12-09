import { useState } from 'react'
import { useAction, useResource } from './useResource'
import { fetchFinance, fetchSystem, sendSmtpTest } from '../services/adminOpsService'
import { adminLive } from '../content/es'

/** Finanzas: MRR, bajas y cuentas por cobrar, con la moneda elegida (CRC primero). */
export function useAdminFinance() {
  const report = useResource(fetchFinance)
  const [currency, setCurrency] = useState('CRC')
  const list = report.data?.currencies ?? []
  const current = list.find((c) => c.currency === currency) ?? list[0] ?? null
  return { ...report, currencies: list.map((c) => c.currency), currency: current?.currency ?? currency, setCurrency, current }
}

/** Estado del sistema y prueba de correo (le llega a quien la pide). */
export function useAdminSystem() {
  const status = useResource(fetchSystem)
  const action = useAction(adminLive.saveError)
  const [sentTo, setSentTo] = useState('')
  const testMail = async () => {
    setSentTo('')
    let to = ''
    const ok = await action.run(async () => {
      to = (await sendSmtpTest()).to
    })
    if (ok) setSentTo(to)
  }
  const state = sentTo && action.state.status === 'ok' ? { status: 'ok' as const, message: adminLive.system.smtpSent(sentTo) } : action.state
  return { status, state, busy: action.busy, testMail }
}
