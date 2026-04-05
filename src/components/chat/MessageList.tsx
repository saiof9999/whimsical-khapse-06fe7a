import { useEffect, useRef } from 'react'
import { Check, CheckCheck } from 'lucide-react'

import type { Message, UserProfile } from '@/lib/chat-types'
import { formatMessageTime } from '@/lib/format'

import { Avatar } from './Avatar'

type ReadState = {
  user_id: string
  last_read_at: string
}

type MessageListProps = {
  currentUserId: string
  messages: Message[]
  participants: UserProfile[]
  reads: ReadState[]
}

function getSeenByAll(
  message: Message,
  currentUserId: string,
  participants: UserProfile[],
  reads: ReadState[],
) {
  const recipientIds = participants
    .map((participant) => participant.id)
    .filter((id) => id !== currentUserId)

  if (!recipientIds.length) {
    return false
  }

  return recipientIds.every((recipientId) => {
    const readState = reads.find((state) => state.user_id === recipientId)
    if (!readState) {
      return false
    }

    return (
      new Date(readState.last_read_at).getTime() >=
      new Date(message.created_at).getTime()
    )
  })
}

export function MessageList({
  currentUserId,
  messages,
  participants,
  reads,
}: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight
    }
  }, [messages])

  if (!messages.length) {
    return (
      <div className="flex h-full items-center justify-center p-10 text-center text-sm text-[var(--text-muted)]">
        Start the conversation. Messages will appear here in real-time.
      </div>
    )
  }

  return (
    <div ref={containerRef} className="flex-1 overflow-y-auto px-4 py-4 md:px-6">
      <div className="space-y-3">
        {messages.map((message) => {
          const isOwn = message.sender_id === currentUserId
          const sender = participants.find(
            (participant) => participant.id === message.sender_id,
          )
          const seen = isOwn
            ? getSeenByAll(message, currentUserId, participants, reads)
            : false

          return (
            <div
              key={message.id}
              className={`flex items-end gap-2 ${
                isOwn ? 'justify-end' : 'justify-start'
              }`}
            >
              {!isOwn && (
                <Avatar
                  name={sender?.name ?? 'User'}
                  avatar={sender?.avatar}
                  size="sm"
                />
              )}
              <div
                className={`max-w-[78%] rounded-2xl px-3 py-2 text-sm shadow-sm md:max-w-[70%] ${
                  isOwn
                    ? 'rounded-br-sm bg-[var(--bubble-own)] text-[var(--text-main)]'
                    : 'rounded-bl-sm bg-[var(--bubble-other)] text-[var(--text-main)]'
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{message.content}</p>
                <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-[var(--text-muted)]">
                  <span>{formatMessageTime(message.created_at)}</span>
                  {isOwn &&
                    (seen ? (
                      <CheckCheck className="h-3 w-3 text-emerald-500" />
                    ) : (
                      <Check className="h-3 w-3" />
                    ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
