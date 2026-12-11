import { computed, effect, signal } from '@angular/core'
import { useAction } from './useResource'
import { fetchChat, fetchChats, sendChatMessage, updateChat, type ChatPage, type ChatSummary } from '../services/whatsappService'
import { chatFilterCounts, filterChats, mergeMessages, type ChatFilter } from '../utils/whatsappChat'
import { panel } from '../content/es'

const text = panel.whatsapp.chats
/** Sin conexión en vivo: la lista y el chat abierto se releen solos cada pocos segundos. */
const LIST_MS = 5000
const THREAD_MS = 4000

type Thread = { chatId: string; page: ChatPage }

/** Vista de chats: lista de conversaciones, la abierta, responder, pausar el bot y marcar atendido. */
export function useWhatsappChats() {
  const chats = signal<ChatSummary[] | null>(null)
  const listError = signal(false)
  const refresh = signal(0)
  const selected = signal<string | null>(null)
  const thread = signal<Thread | null>(null)
  const draft = signal('')
  const filter = signal<ChatFilter>('all')
  const action = useAction(text.failed)
  /** Marca al final de la conversación: la vista la registra para que el hook baje hasta ella. */
  const endEl = signal<HTMLElement | null>(null)

  /** Página recibida del servidor: se suma a lo cargado y se conserva si hay mensajes anteriores. */
  const apply = (chatId: string, page: ChatPage, older = false) => {
    thread.update((prev) => {
      if (prev?.chatId !== chatId) return { chatId, page }
      const messages = mergeMessages(prev.page.messages, page.messages)
      return { chatId, page: { botPaused: older ? prev.page.botPaused : page.botPaused, messages, more: older ? page.more : prev.page.more } }
    })
  }

  effect((onCleanup) => {
    refresh()
    const controller = new AbortController()
    const load = () =>
      fetchChats(controller.signal)
        .then((r) => {
          chats.set(r.chats)
          listError.set(false)
        })
        .catch(() => !controller.signal.aborted && listError.set(true))
    void load()
    const timer = setInterval(() => void load(), LIST_MS)
    onCleanup(() => {
      controller.abort()
      clearInterval(timer)
    })
  })

  effect((onCleanup) => {
    const chatId = selected()
    if (!chatId) return
    const controller = new AbortController()
    const load = () => fetchChat(chatId, controller.signal).then((page) => apply(chatId, page)).catch(() => undefined)
    void load()
    const timer = setInterval(() => void load(), THREAD_MS)
    onCleanup(() => {
      controller.abort()
      clearInterval(timer)
    })
  })

  const page = computed(() => (thread() && thread()!.chatId === selected() ? thread()!.page : null))
  const lastId = computed(() => page()?.messages.at(-1)?.id)
  effect(() => {
    lastId()
    endEl()?.scrollIntoView?.({ block: 'end' })
  })

  const change = async (work: () => Promise<ChatPage>, done: string) => {
    const chatId = selected()
    if (!chatId || action.busy()) return false
    const ok = await action.run(async () => apply(chatId, await work()), done)
    if (ok) refresh.update((n) => n + 1)
    return ok
  }

  return {
    chats: chats.asReadonly(),
    filter: filter.asReadonly(),
    setFilter: (value: ChatFilter) => filter.set(value),
    /** Chats del filtro elegido (la lista), y cuántos hay en cada filtro. */
    visible: computed(() => filterChats(chats() ?? [], filter())),
    counts: computed(() => chatFilterCounts(chats() ?? [])),
    /** Pone en la caja de respuesta el borrador de la IA, para revisarlo antes de enviarlo. */
    useSuggestion: (suggestion: string) => draft.set(suggestion),
    listError: listError.asReadonly(),
    reload: () => refresh.update((n) => n + 1),
    selected: selected.asReadonly(),
    chat: computed(() => chats()?.find((c) => c.chatId === selected()) ?? null),
    open: (chatId: string | null) => selected.set(chatId),
    page,
    endEl,
    draft,
    action,
    send: async () => {
      const message = draft().trim()
      const chatId = selected()
      if (!message || !chatId) return
      if (await change(() => sendChatMessage(chatId, message), text.sent)) draft.set('')
    },
    setPaused: (paused: boolean) => change(() => updateChat(selected()!, { botPaused: paused }), paused ? text.paused : text.resumed),
    markHandled: () => change(() => updateChat(selected()!, { handled: true }), text.handled),
    loadOlder: async () => {
      const first = page()?.messages[0]?.id
      const chatId = selected()
      if (!chatId || !first) return
      await action.run(async () => apply(chatId, await fetchChat(chatId, new AbortController().signal, first), true))
    },
  }
}

export type WhatsappChatsState = ReturnType<typeof useWhatsappChats>
