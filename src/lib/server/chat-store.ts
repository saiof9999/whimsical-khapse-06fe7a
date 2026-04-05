import { getStore } from '@netlify/blobs'

import type {
  Conversation,
  ConversationSummary,
  Message,
  PresenceState,
  UserProfile,
} from '@/lib/chat-types'

const usersStore = getStore('chat-users')
const conversationsStore = getStore('chat-conversations')
const membersStore = getStore('chat-members')
const messagesStore = getStore('chat-messages')
const presenceStore = getStore('chat-presence')
const typingStore = getStore('chat-typing')
const readsStore = getStore('chat-read-receipts')

function nowIso() {
  return new Date().toISOString()
}

function createId() {
  return crypto.randomUUID()
}

async function getConversationById(id: string) {
  return conversationsStore.get(id, { type: 'json' }) as Promise<Conversation | null>
}

async function getLastMessage(conversationId: string) {
  const { blobs } = await messagesStore.list({
    prefix: `${conversationId}/`,
  })

  if (!blobs.length) {
    return null
  }

  const sorted = blobs
    .map((entry) => entry.key)
    .sort((a, b) => a.localeCompare(b))
  const latest = sorted[sorted.length - 1]
  return messagesStore.get(latest, { type: 'json' }) as Promise<Message | null>
}

async function getReadAt(conversationId: string, userId: string) {
  const state = await readsStore.get(`${conversationId}/${userId}`, { type: 'json' }) as
    | { last_read_at: string }
    | null

  return state?.last_read_at ?? null
}

export async function ensureUserProfile(input: {
  id: string
  name: string
  avatar?: string | null
  email?: string | null
}) {
  const existing = await usersStore.get(input.id, { type: 'json' }) as UserProfile | null

  if (existing) {
    const merged: UserProfile = {
      ...existing,
      name: input.name || existing.name,
      avatar: input.avatar ?? existing.avatar ?? null,
      email: input.email ?? existing.email ?? null,
    }
    await usersStore.setJSON(input.id, merged)
    return merged
  }

  const created: UserProfile = {
    id: input.id,
    name: input.name,
    avatar: input.avatar ?? null,
    email: input.email ?? null,
    created_at: nowIso(),
  }

  await usersStore.setJSON(input.id, created)
  return created
}

export async function getUserProfile(userId: string) {
  return usersStore.get(userId, { type: 'json' }) as Promise<UserProfile | null>
}

export async function searchUsers(query: string, currentUserId: string) {
  const { blobs } = await usersStore.list()
  const lower = query.trim().toLowerCase()

  const records = await Promise.all(
    blobs.map(async (entry) =>
      usersStore.get(entry.key, { type: 'json' }) as Promise<UserProfile | null>,
    ),
  )

  return records
    .filter((record): record is UserProfile => Boolean(record))
    .filter((record) => record.id !== currentUserId)
    .filter((record) => {
      if (!lower) return true
      return (
        record.name.toLowerCase().includes(lower) ||
        (record.email?.toLowerCase().includes(lower) ?? false)
      )
    })
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, 50)
}

export async function setPresence(userId: string) {
  const state = {
    user_id: userId,
    last_seen: nowIso(),
  }

  await presenceStore.setJSON(userId, state)
  return state
}

export async function getPresence(userIds: string[]) {
  const uniqueIds = Array.from(new Set(userIds))
  const threshold = Date.now() - 60_000

  const statuses = await Promise.all(
    uniqueIds.map(async (userId) => {
      const state = await presenceStore.get(userId, { type: 'json' }) as
        | { user_id: string; last_seen: string }
        | null

      const lastSeen = state?.last_seen ?? new Date(0).toISOString()
      const isOnline = new Date(lastSeen).getTime() > threshold
      const output: PresenceState = {
        user_id: userId,
        is_online: isOnline,
        last_seen: lastSeen,
      }

      return output
    }),
  )

  return statuses
}

export async function setTypingState(input: {
  conversationId: string
  userId: string
  isTyping: boolean
}) {
  const key = `${input.conversationId}/${input.userId}`

  if (!input.isTyping) {
    await typingStore.delete(key)
    return
  }

  await typingStore.setJSON(key, {
    conversation_id: input.conversationId,
    user_id: input.userId,
    updated_at: nowIso(),
  })
}

export async function getTypingUsers(conversationId: string, excludeUserId: string) {
  const { blobs } = await typingStore.list({
    prefix: `${conversationId}/`,
  })

  const typing = await Promise.all(
    blobs.map(async (entry) =>
      typingStore.get(entry.key, { type: 'json' }) as Promise<
        | { user_id: string; updated_at: string }
        | null
      >,
    ),
  )

  const cutoff = Date.now() - 5_000

  return typing
    .filter((entry): entry is { user_id: string; updated_at: string } => Boolean(entry))
    .filter((entry) => entry.user_id !== excludeUserId)
    .filter((entry) => new Date(entry.updated_at).getTime() > cutoff)
    .map((entry) => entry.user_id)
}

export async function createConversation(creatorId: string, participantId: string) {
  if (creatorId === participantId) {
    throw new Error('Cannot start a conversation with yourself')
  }

  const creatorMemberships = await membersStore.list({ prefix: `${creatorId}/` })

  for (const membership of creatorMemberships.blobs) {
    const conversationId = membership.key.split('/')[1]
    if (!conversationId) {
      continue
    }

    const existingConversation = await getConversationById(conversationId)
    if (!existingConversation) {
      continue
    }

    if (
      existingConversation.participant_ids.length === 2 &&
      existingConversation.participant_ids.includes(creatorId) &&
      existingConversation.participant_ids.includes(participantId)
    ) {
      return existingConversation
    }
  }

  const conversation: Conversation = {
    id: createId(),
    created_at: nowIso(),
    participant_ids: [creatorId, participantId],
  }

  await conversationsStore.setJSON(conversation.id, conversation)

  await Promise.all(
    conversation.participant_ids.map((userId) =>
      membersStore.setJSON(`${userId}/${conversation.id}`, {
        conversation_id: conversation.id,
        updated_at: conversation.created_at,
      }),
    ),
  )

  await readsStore.setJSON(`${conversation.id}/${creatorId}`, {
    user_id: creatorId,
    last_read_at: conversation.created_at,
  })

  return conversation
}

export async function listConversations(userId: string) {
  const memberships = await membersStore.list({ prefix: `${userId}/` })

  const summaries = await Promise.all(
    memberships.blobs.map(async (entry) => {
      const conversationId = entry.key.split('/')[1]
      if (!conversationId) return null

      const conversation = await getConversationById(conversationId)
      if (!conversation) return null

      const participantProfiles = await Promise.all(
        conversation.participant_ids.map((id) => getUserProfile(id)),
      )

      const lastMessage = await getLastMessage(conversation.id)
      const readAt = await getReadAt(conversation.id, userId)
      const messages = await listMessages(conversation.id)
      const unread = messages.filter(
        (message) =>
          message.sender_id !== userId &&
          (!readAt || new Date(message.created_at).getTime() > new Date(readAt).getTime()),
      ).length

      const summary: ConversationSummary = {
        conversation,
        participants: participantProfiles.filter((profile): profile is UserProfile => Boolean(profile)),
        last_message: lastMessage,
        unread_count: unread,
      }

      return summary
    }),
  )

  return summaries
    .filter((summary): summary is ConversationSummary => Boolean(summary))
    .sort((a, b) => {
      const aTime = a.last_message?.created_at ?? a.conversation.created_at
      const bTime = b.last_message?.created_at ?? b.conversation.created_at
      return bTime.localeCompare(aTime)
    })
}

export async function listMessages(conversationId: string, since?: string) {
  const { blobs } = await messagesStore.list({ prefix: `${conversationId}/` })

  const records = await Promise.all(
    blobs.map(async (entry) =>
      messagesStore.get(entry.key, { type: 'json' }) as Promise<Message | null>,
    ),
  )

  return records
    .filter((record): record is Message => Boolean(record))
    .filter((record) => (since ? new Date(record.created_at).getTime() > new Date(since).getTime() : true))
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
}

export async function sendMessage(input: {
  conversationId: string
  senderId: string
  content: string
}) {
  const conversation = await getConversationById(input.conversationId)
  if (!conversation) {
    throw new Error('Conversation not found')
  }

  if (!conversation.participant_ids.includes(input.senderId)) {
    throw new Error('Not a conversation member')
  }

  const message: Message = {
    id: createId(),
    conversation_id: input.conversationId,
    sender_id: input.senderId,
    content: input.content,
    created_at: nowIso(),
  }

  const key = `${input.conversationId}/${message.created_at}_${message.id}`
  await messagesStore.setJSON(key, message)

  await Promise.all(
    conversation.participant_ids.map((userId) =>
      membersStore.setJSON(`${userId}/${conversation.id}`, {
        conversation_id: conversation.id,
        updated_at: message.created_at,
      }),
    ),
  )

  await readsStore.setJSON(`${conversation.id}/${input.senderId}`, {
    user_id: input.senderId,
    last_read_at: message.created_at,
  })

  return message
}

export async function markConversationRead(conversationId: string, userId: string) {
  const conversation = await getConversationById(conversationId)
  if (!conversation || !conversation.participant_ids.includes(userId)) {
    throw new Error('Conversation not found')
  }

  const messages = await listMessages(conversationId)
  const lastMessageTime = messages[messages.length - 1]?.created_at ?? nowIso()

  await readsStore.setJSON(`${conversationId}/${userId}`, {
    user_id: userId,
    last_read_at: lastMessageTime,
  })

  return {
    conversation_id: conversationId,
    user_id: userId,
    last_read_at: lastMessageTime,
  }
}

export async function getConversationReadStates(conversationId: string) {
  const { blobs } = await readsStore.list({ prefix: `${conversationId}/` })

  const states = await Promise.all(
    blobs.map(async (entry) =>
      readsStore.get(entry.key, { type: 'json' }) as Promise<
        | {
            user_id: string
            last_read_at: string
          }
        | null
      >,
    ),
  )

  return states.filter(
    (entry): entry is { user_id: string; last_read_at: string } => Boolean(entry),
  )
}
