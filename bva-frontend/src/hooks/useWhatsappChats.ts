import { useCallback, useEffect, useRef, useState } from 'react'
import { useAction } from './useResource'
import { fetchChat, fetchChats, sendChatMessage, updateChat, type ChatPage, type ChatSummary } from '../services/whatsappService'
import { mergeMessages } from '../utils/whatsappChat'
import { panel } from '../content/es'

const text = panel.whatsapp.chats
/** Sin conexión en vivo: la lista y el chat abierto se releen solos cada pocos segundos. */
const LIST_MS = 5000
const THREAD_MS = 4000

type Thread = { chatId: string; page: ChatPage }

/** Vista de chats: lista de conversaciones, la abierta, responder, pausar el bot y marcar atendido. */
export function useWhatsappChats() {
  const [chats, setChats] = useState<ChatSummary[] | null>(null)
  const [listError, setListError] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [thread, setThread] = useState<Thread | null>(null)
  const [draft, setDraft] = useState('')
  const action = useAction(text.failed)
  const endRef = useRef<HTMLDivElement>(null)

  /** Página recibida del servidor: se suma a lo cargado y se conserva si hay mensajes anteriores. */
  const apply = useCallback((chatId: string, page: ChatPage, older = false) => {
    setThread((prev) => {
      if (prev?.chatId !== chatId) return { chatId, page }
      const messages = mergeMessages(prev.page.messages, page.messages)
      return { chatId, page: { botPaused: older ? prev.page.botPaused : page.botPaused, messages, more: older ? page.more : prev.page.more } }
    })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const load = () =>
      fetchChats(controller.signal)
        .then((r) => {
          setChats(r.chats)
          setListError(false)
        })
        .catch(() => !controller.signal.aborted && setListError(true))
    void load()
    const timer = setInterval(() => void load(), LIST_MS)
    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [refresh])

  useEffect(() => {
    if (!selected) return
    const controller = new AbortController()
    const load = () => fetchChat(selected, controller.signal).then((page) => apply(selected, page)).catch(() => undefined)
    void load()
    const timer = setInterval(() => void load(), THREAD_MS)
    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [selected, apply])

  const page = thread && thread.chatId === selected ? thread.page : null
  const lastId = page?.messages.at(-1)?.id
  useEffect(() => endRef.current?.scrollIntoView?.({ block: 'end' }), [lastId])

  const change = async (work: () => Promise<ChatPage>, done: string) => {
    if (!selected || action.busy) return false
    const chatId = selected
    const ok = await action.run(async () => apply(chatId, await work()), done)
    if (ok) setRefresh((n) => n + 1)
    return ok
  }

  return {
    chats,
    listError,
    reload: () => setRefresh((n) => n + 1),
    selected,
    chat: chats?.find((c) => c.chatId === selected) ?? null,
    open: (chatId: string | null) => setSelected(chatId),
    page,
    endRef,
    draft,
    setDraft,
    action,
    send: async () => {
      const message = draft.trim()
      if (!message || !selected) return
      if (await change(() => sendChatMessage(selected, message), text.sent)) setDraft('')
    },
    setPaused: (paused: boolean) => change(() => updateChat(selected!, { botPaused: paused }), paused ? text.paused : text.resumed),
    markHandled: () => change(() => updateChat(selected!, { handled: true }), text.handled),
    loadOlder: async () => {
      const first = page?.messages[0]?.id
      if (!selected || !first) return
      const chatId = selected
      await action.run(async () => apply(chatId, await fetchChat(chatId, new AbortController().signal, first), true))
    },
  }
}

export type WhatsappChatsState = ReturnType<typeof useWhatsappChats>
