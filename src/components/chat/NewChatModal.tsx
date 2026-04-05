import { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'

import type { UserProfile } from '@/lib/chat-types'

import { Avatar } from './Avatar'

type NewChatModalProps = {
  open: boolean
  users: UserProfile[]
  onClose: () => void
  onSearch: (query: string) => Promise<void>
  onStartConversation: (participantId: string) => Promise<void>
}

export function NewChatModal({
  open,
  users,
  onClose,
  onSearch,
  onStartConversation,
}: NewChatModalProps) {
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (open) {
      onSearch('').catch(() => {
        // Best effort load.
      })
    }
  }, [onSearch, open])

  if (!open) {
    return null
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/30 p-0 md:place-items-center md:p-6">
      <div className="h-[78vh] w-full rounded-t-3xl bg-[var(--surface-main)] p-4 shadow-2xl md:h-auto md:max-h-[80vh] md:max-w-lg md:rounded-3xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--text-main)]">New chat</h2>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full bg-[var(--surface-soft)] text-[var(--text-main)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-3 flex items-center gap-2 rounded-2xl border border-[var(--border-main)] px-3">
          <Search className="h-4 w-4 text-[var(--text-muted)]" />
          <input
            value={query}
            onChange={(event) => {
              const next = event.target.value
              setQuery(next)
              onSearch(next).catch(() => {
                // Best effort search.
              })
            }}
            placeholder="Search people"
            className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-muted)]"
          />
        </div>

        <div className="space-y-1 overflow-y-auto pb-2">
          {users.map((user) => (
            <button
              key={user.id}
              type="button"
              onClick={async () => {
                await onStartConversation(user.id)
                onClose()
              }}
              className="flex w-full items-center gap-3 rounded-2xl p-3 text-left transition hover:bg-[var(--surface-soft)]"
            >
              <Avatar name={user.name} avatar={user.avatar} />
              <div>
                <p className="text-sm font-semibold text-[var(--text-main)]">{user.name}</p>
                <p className="text-xs text-[var(--text-muted)]">{user.email || 'No email available'}</p>
              </div>
            </button>
          ))}
          {!users.length && (
            <p className="p-4 text-sm text-[var(--text-muted)]">No users found.</p>
          )}
        </div>
      </div>
    </div>
  )
}
