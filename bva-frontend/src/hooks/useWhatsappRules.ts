import { useState } from 'react'
import { useAction, useResource } from './useResource'
import { deleteRule, fetchRules, saveRule, type WhatsappRule } from '../services/whatsappService'
import { panel } from '../content/es'

const text = panel.whatsapp.rules

/** Respuestas automáticas de WhatsApp (solo dueño y administrador). */
export function useWhatsappRules() {
  const resource = useResource(fetchRules)
  const action = useAction(text.failed)
  const [editing, setEditing] = useState<WhatsappRule | null>(null)
  const [contains, setContains] = useState('')
  const [reply, setReply] = useState('')
  const [asking, setAsking] = useState<WhatsappRule | null>(null)

  const reset = () => {
    setEditing(null)
    setContains('')
    setReply('')
  }

  const save = async () => {
    if (action.busy || !contains.trim() || !reply.trim()) return
    const ok = await action.run(
      () => saveRule({ id: editing?.id, contains: contains.trim(), reply: reply.trim() }),
      editing ? text.updated : text.created,
    )
    if (ok) {
      reset()
      resource.reload()
    }
  }

  const confirmRemove = async () => {
    if (!asking || action.busy) return
    const target = asking
    const ok = await action.run(() => deleteRule(target.id), text.removed)
    setAsking(null)
    if (ok) {
      if (editing?.id === target.id) reset()
      resource.reload()
    }
  }

  return {
    ...resource,
    items: resource.data?.items ?? [],
    action,
    editing,
    contains,
    setContains,
    reply,
    setReply,
    save,
    cancel: reset,
    edit: (rule: WhatsappRule) => {
      setEditing(rule)
      setContains(rule.contains)
      setReply(rule.reply)
    },
    asking,
    ask: (rule: WhatsappRule) => setAsking(rule),
    keep: () => setAsking(null),
    confirmRemove,
  }
}
