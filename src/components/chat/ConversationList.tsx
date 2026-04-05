import type { ConversationSummary, PresenceState } from '@/lib/chat-types'
import { formatConversationTime } from '@/lib/format'

import { Avatar } from './Avatar'

type ConversationListProps = {
  currentUserId: string
  conversations: ConversationSummary[]
  activeConversationId: string | null
  onSelect: (id: string) => void
  presenceMap: Record<string, PresenceState>
}

export function ConversationList({
  currentUserId,
  conversations,
  activeConversationId,
  onSelect,
  presenceMap,
}: ConversationListProps) {
  if (!conversations.length) {
    return (
      <div className="p-6 text-sm text-[var(--text-muted)]">
        No conversations yet. Start one from the + button.
      </div>
    )
  }

  return (
    <div className="space-y-1 p-2">
      {conversations.map((summary) => {
        const other =
          summary.participants.find((participant) => participant.id !== currentUserId) ??
          summary.participants[0]

        const isActive = summary.conversation.id === activeConversationId

        return (
          <button
            key={summary.conversation.id}
            type="button"
            onClick={() => onSelect(summary.conversation.id)}
            className={`w-full rounded-2xl p-3 text-left transition ${
              isActive
                ? 'bg-[var(--surface-accent)]'
                : 'hover:bg-[var(--surface-soft)]'
            }`}
          >
            <div className="flex items-center gap-3">
              <Avatar
                name={other?.name ?? 'Unknown'}
                avatar={other?.avatar}
                presence={other ? presenceMap[other.id] : undefined}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-[var(--text-main)]">
                    {other?.name ?? 'Unknown user'}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {formatConversationTime(
                      summary.last_message?.created_at ??
                        summary.conversation.created_at,
                    )}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-xs text-[var(--text-muted)]">
                    {summary.last_message?.content ?? 'No messages yet'}
                  </p>
                  {summary.unread_count > 0 && (
                    <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-semibold text-white">
                      {summary.unread_count}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}
