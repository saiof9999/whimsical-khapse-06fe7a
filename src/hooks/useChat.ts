import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type { AuthUser } from '@/hooks/useAuth'
import type {
  ConversationSummary,
  Message,
  PresenceState,
  UserProfile,
} from '@/lib/chat-types'
import { authedFetch } from '@/lib/http'

type ReadState = {
  user_id: string
  last_read_at: string
}

export function useChat(currentUser: AuthUser | null) {
  const [conversations, setConversations] = useState<ConversationSummary[]>([])
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    null,
  )
  const [messages, setMessages] = useState<Message[]>([])
  const [reads, setReads] = useState<ReadState[]>([])
  const [typingUserIds, setTypingUserIds] = useState<string[]>([])
  const [presenceMap, setPresenceMap] = useState<Record<string, PresenceState>>({})
  const [users, setUsers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const typingTimeoutRef = useRef<number | null>(null)

  const activeConversation = useMemo(
    () =>
      conversations.find(
        (entry) => entry.conversation.id === activeConversationId,
      ) ?? null,
    [conversations, activeConversationId],
  )

  const otherParticipants = useMemo(() => {
    if (!activeConversation || !currentUser) {
      return []
    }

    return activeConversation.participants.filter(
      (participant) => participant.id !== currentUser.id,
    )
  }, [activeConversation, currentUser])

  const loadConversations = useCallback(async () => {
    if (!currentUser) {
      return
    }

    const response = await authedFetch('/api/conversations')
    const body = (await response.json()) as { conversations: ConversationSummary[] }
    setConversations(body.conversations)

    if (!activeConversationId && body.conversations.length > 0) {
      setActiveConversationId(body.conversations[0].conversation.id)
    }

    if (
      activeConversationId &&
      !body.conversations.some(
        (conversation) => conversation.conversation.id === activeConversationId,
      )
    ) {
      setActiveConversationId(body.conversations[0]?.conversation.id ?? null)
    }
  }, [activeConversationId, currentUser])

  const loadMessages = useCallback(async () => {
    if (!activeConversationId) {
      setMessages([])
      setReads([])
      return
    }

    const response = await authedFetch(
      `/api/messages?conversation_id=${encodeURIComponent(activeConversationId)}`,
    )
    const body = (await response.json()) as {
      messages: Message[]
      reads: ReadState[]
    }

    setMessages(body.messages)
    setReads(body.reads)
  }, [activeConversationId])

  const markRead = useCallback(async () => {
    if (!activeConversationId) {
      return
    }

    await authedFetch('/api/messages', {
      method: 'PATCH',
      body: JSON.stringify({
        conversation_id: activeConversationId,
      }),
    })
  }, [activeConversationId])

  const loadTyping = useCallback(async () => {
    if (!activeConversationId) {
      setTypingUserIds([])
      return
    }

    const response = await authedFetch(
      `/api/typing?conversation_id=${encodeURIComponent(activeConversationId)}`,
    )
    const body = (await response.json()) as { typing_user_ids: string[] }
    setTypingUserIds(body.typing_user_ids)
  }, [activeConversationId])

  const loadPresence = useCallback(async () => {
    if (!conversations.length) {
      return
    }

    const participantIds = new Set<string>()
    for (const conversation of conversations) {
      for (const participant of conversation.participants) {
        participantIds.add(participant.id)
      }
    }

    const response = await authedFetch(
      `/api/presence?ids=${encodeURIComponent(Array.from(participantIds).join(','))}`,
    )
    const body = (await response.json()) as { statuses: PresenceState[] }

    const map: Record<string, PresenceState> = {}
    for (const status of body.statuses) {
      map[status.user_id] = status
    }

    setPresenceMap(map)
  }, [conversations])

  const heartbeat = useCallback(async () => {
    if (!currentUser) {
      return
    }

    await authedFetch('/api/presence', {
      method: 'POST',
    })
  }, [currentUser])

  const searchUsers = useCallback(async (query: string) => {
    const response = await authedFetch(`/api/users?q=${encodeURIComponent(query)}`)
    const body = (await response.json()) as { users: UserProfile[] }
    setUsers(body.users)
  }, [])

  const createConversation = useCallback(async (participantId: string) => {
    const response = await authedFetch('/api/conversations', {
      method: 'POST',
      body: JSON.stringify({
        participant_id: participantId,
      }),
    })

    const body = (await response.json()) as {
      conversation: ConversationSummary | null
    }

    await loadConversations()

    if (body.conversation) {
      setActiveConversationId(body.conversation.conversation.id)
      setMessages([])
    }
  }, [loadConversations])

  const sendMessage = useCallback(async (content: string) => {
    if (!activeConversationId || !content.trim()) {
      return
    }

    await authedFetch('/api/messages', {
      method: 'POST',
      body: JSON.stringify({
        conversation_id: activeConversationId,
        content: content.trim(),
      }),
    })

    await Promise.all([loadMessages(), loadConversations()])
  }, [activeConversationId, loadConversations, loadMessages])

  const setTyping = useCallback(async (isTyping: boolean) => {
    if (!activeConversationId) {
      return
    }

    await authedFetch('/api/typing', {
      method: 'POST',
      body: JSON.stringify({
        conversation_id: activeConversationId,
        is_typing: isTyping,
      }),
    })
  }, [activeConversationId])

  const queueTyping = useCallback(async () => {
    await setTyping(true)

    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current)
    }

    typingTimeoutRef.current = window.setTimeout(() => {
      setTyping(false).catch(() => {
        // Best effort typing cleanup.
      })
    }, 1400)
  }, [setTyping])

  useEffect(() => {
    if (!currentUser) {
      setConversations([])
      setActiveConversationId(null)
      setMessages([])
      setReads([])
      setTypingUserIds([])
      setPresenceMap({})
      setLoading(false)
      return
    }

    let active = true

    const bootstrap = async () => {
      setLoading(true)
      setError(null)

      try {
        await Promise.all([loadConversations(), heartbeat()])
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load chats')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    bootstrap()

    const conversationPoll = window.setInterval(() => {
      loadConversations().catch(() => {
        // Polling should not crash the app.
      })
    }, 2500)

    const heartbeatPoll = window.setInterval(() => {
      heartbeat().catch(() => {
        // Best effort presence heartbeat.
      })
    }, 20_000)

    return () => {
      active = false
      window.clearInterval(conversationPoll)
      window.clearInterval(heartbeatPoll)
    }
  }, [currentUser, heartbeat, loadConversations])

  useEffect(() => {
    if (!currentUser || !activeConversationId) {
      return
    }

    loadMessages()
      .then(markRead)
      .catch(() => {
        // Initial message load failure is surfaced by polling.
      })

    const messagesPoll = window.setInterval(() => {
      loadMessages()
        .then(markRead)
        .catch(() => {
          // Poll failure is non-fatal.
        })
    }, 1300)

    const typingPoll = window.setInterval(() => {
      loadTyping().catch(() => {
        // Typing indicator poll failure is non-fatal.
      })
    }, 1200)

    return () => {
      window.clearInterval(messagesPoll)
      window.clearInterval(typingPoll)
      setTyping(false).catch(() => {
        // Best effort cleanup.
      })
    }
  }, [activeConversationId, currentUser, loadMessages, loadTyping, markRead, setTyping])

  useEffect(() => {
    loadPresence().catch(() => {
      // Presence poll failure is non-fatal.
    })

    const presencePoll = window.setInterval(() => {
      loadPresence().catch(() => {
        // Presence poll failure is non-fatal.
      })
    }, 4000)

    return () => {
      window.clearInterval(presencePoll)
    }
  }, [loadPresence])

  return {
    conversations,
    activeConversation,
    activeConversationId,
    setActiveConversationId,
    messages,
    reads,
    typingUserIds,
    presenceMap,
    users,
    loading,
    error,
    searchUsers,
    createConversation,
    sendMessage,
    queueTyping,
    refresh: loadConversations,
    otherParticipants,
  }
}
