export type UserProfile = {
  id: string
  name: string
  avatar: string | null
  created_at: string
  email?: string | null
}

export type Conversation = {
  id: string
  created_at: string
  participant_ids: string[]
}

export type Message = {
  id: string
  conversation_id: string
  sender_id: string
  content: string
  created_at: string
}

export type ConversationSummary = {
  conversation: Conversation
  participants: UserProfile[]
  last_message: Message | null
  unread_count: number
}

export type PresenceState = {
  user_id: string
  is_online: boolean
  last_seen: string
}
