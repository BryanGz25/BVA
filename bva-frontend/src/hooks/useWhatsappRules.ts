import { computed, signal } from '@angular/core'
import { useAction, useResource } from './useResource'
import { deleteRule, fetchRules, saveRule, type WhatsappRule } from '../services/whatsappService'
import { panel } from '../content/es'

const text = panel.whatsapp.rules

/** Respuestas automáticas de WhatsApp (solo dueño y administrador). */
export function useWhatsappRules() {
  const resource = useResource(fetchRules)
  const action = useAction(text.failed)
  const editing = signal<WhatsappRule | null>(null)
  const contains = signal('')
  const reply = signal('')
  const asking = signal<WhatsappRule | null>(null)

  const reset = () => {
    editing.set(null)
    contains.set('')
    reply.set('')
  }

  const save = async () => {
    if (action.busy() || !contains().trim() || !reply().trim()) return
    const ok = await action.run(
      () => saveRule({ id: editing()?.id, contains: contains().trim(), reply: reply().trim() }),
      editing() ? text.updated : text.created,
    )
    if (ok) {
      reset()
      resource.reload()
    }
  }

  const confirmRemove = async () => {
    const target = asking()
    if (!target || action.busy()) return
    const ok = await action.run(() => deleteRule(target.id), text.removed)
    asking.set(null)
    if (ok) {
      if (editing()?.id === target.id) reset()
      resource.reload()
    }
  }

  return {
    ...resource,
    items: computed(() => resource.data()?.items ?? []),
    action,
    editing: editing.asReadonly(),
    contains,
    reply,
    save,
    cancel: reset,
    edit: (rule: WhatsappRule) => {
      editing.set(rule)
      contains.set(rule.contains)
      reply.set(rule.reply)
    },
    asking: asking.asReadonly(),
    ask: (rule: WhatsappRule) => asking.set(rule),
    keep: () => asking.set(null),
    confirmRemove,
  }
}
