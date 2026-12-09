import { signal } from '@angular/core'
import { cancelLoginStep, confirmAdminSetup, startAdminSetup, verifyAdminCode } from '../services/authService'
import { login } from '../content/es'
import { digitsOnly, recoveryFile, tidyRecovery } from '../utils/totpDisplay'
import { IS_BROWSER } from '../utils/browser'
import { downloadFile } from './usePanelData'
import { failureText, type LoginUi } from './loginUi'

const text = login.twoStep

/** verify = código de la app o de recuperación; setup = primera vez; recovery = códigos de un solo uso. */
export type SecondFactorStage = 'off' | 'verify' | 'setup' | 'recovery'

/**
 * Segundo factor del equipo de BVA. Después de la contraseña, la sesión solo se abre con el código de la
 * app autenticadora (o uno de recuperación). La primera vez se configura la app y se entregan los
 * códigos de recuperación, que se muestran una sola vez. Nada de esto se guarda en el navegador.
 */
export function useSecondFactor(ui: LoginUi, { onSignedIn, onLeft }: { onSignedIn: () => void; onLeft: () => void }) {
  const stage = signal<SecondFactorStage>('off')
  const code = signal('')
  const recoveryMode = signal(false)
  const secret = signal('')
  const otpauthUrl = signal('')
  const recoveryCodes = signal<string[]>([])
  const saved = signal(false)
  const copied = signal<'key' | 'codes' | null>(null)

  const reset = () => {
    stage.set('off')
    code.set('')
    recoveryMode.set(false)
    secret.set('')
    otpauthUrl.set('')
    recoveryCodes.set([])
    saved.set(false)
    copied.set(null)
  }

  /** Lo llama el formulario cuando la contraseña ya fue aceptada. */
  const begin = async (next: 'verify' | 'setup') => {
    reset()
    stage.set(next)
    ui.status.set('idle')
    ui.message.set(next === 'setup' ? text.setup.loading : '')
    if (next === 'setup') await loadKey()
  }

  const loadKey = async () => {
    try {
      const setup = await startAdminSetup()
      secret.set(setup.secret)
      otpauthUrl.set(setup.otpauthUrl)
      ui.message.set('')
    } catch {
      ui.status.set('error')
      ui.message.set(text.setup.loadFailed)
    }
  }

  /** Lo que se escribe: 6 dígitos, o un código de recuperación con su guion. */
  const setCode = (value: string) => {
    code.set(recoveryMode() ? tidyRecovery(value) : digitsOnly(value))
    ui.status.update((current) => (current === 'error' ? 'idle' : current))
  }

  const toggleRecovery = () => {
    recoveryMode.update((on) => !on)
    code.set('')
    ui.message.set('')
    ui.status.set('idle')
  }

  const submit = async (event: Event) => {
    event.preventDefault()
    const value = code()
    if (!value || ui.status() === 'sending') return
    ui.status.set('sending')
    ui.message.set('')
    try {
      if (stage() === 'setup') {
        recoveryCodes.set(await confirmAdminSetup(value))
        stage.set('recovery')
        ui.status.set('idle')
        return
      }
      await verifyAdminCode(value)
      onSignedIn()
    } catch (error) {
      ui.status.set('error')
      ui.message.set(failureText(error, { ...text, network: login.form.network }))
    }
  }

  const copy = async (what: 'key' | 'codes') => {
    if (!IS_BROWSER || !navigator.clipboard) return
    await navigator.clipboard.writeText(what === 'key' ? secret() : recoveryCodes().join('\n'))
    copied.set(what)
  }

  const download = () => downloadFile(text.recovery.file, recoveryFile(recoveryCodes()), 'text/plain')

  /** Ya guardó los códigos: entra al panel. */
  const finish = () => {
    if (saved()) onSignedIn()
  }

  /** Vuelve a la contraseña. El servidor invalida el paso pendiente. */
  const cancel = async () => {
    try {
      await cancelLoginStep()
    } catch {
      // Aunque no se pueda avisar al servidor, la persona vuelve a la contraseña: el paso vence solo.
    }
    reset()
    ui.status.set('idle')
    ui.message.set('')
    onLeft()
  }

  return { stage, code, recoveryMode, secret, otpauthUrl, recoveryCodes, saved, copied, begin, setCode, toggleRecovery, submit, copy, download, finish, cancel }
}

export type SecondFactorApi = ReturnType<typeof useSecondFactor>
