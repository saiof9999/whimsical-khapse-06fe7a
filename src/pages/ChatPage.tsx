import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  LogOut,
  Menu,
  MessageCirclePlus,
  Moon,
  Sun,
} from 'lucide-react'

import { Avatar } from '@/components/chat/Avatar'
import { ConversationList } from '@/components/chat/ConversationList'
import { MessageComposer } from '@/components/chat/MessageComposer'
import { MessageList } from '@/components/chat/MessageList'
import { NewChatModal } from '@/components/chat/NewChatModal'
import { useChat } from '@/hooks/useChat'
import { useTheme } from '@/hooks/useTheme'
import type { AuthUser } from '@/hooks/useAuth'

type ChatPageProps = {
  user: AuthUser
  onSignOut: () => Promise<void>
}

export function ChatPage({ user, onSignOut }: ChatPageProps) {
  const [showContacts, setShowContacts] = useState(false)
  const [showSidebar, setShowSidebar] = useState(true)

  const {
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
    otherParticipants,
  } = useChat(user)

  const { theme, toggleTheme } = useTheme()

  const typingNames = useMemo(() => {
    if (!activeConversation) {
      return []
    }

    return activeConversation.participants
      .filter((participant) => typingUserIds.includes(participant.id))
      .map((participant) => participant.name)
  }, [activeConversation, typingUserIds])

  const mobileHasActive = Boolean(activeConversationId)

  return (
    <div className="chat-shell">
      <NewChatModal
        open={showContacts}
        users={users}
        onClose={() => setShowContacts(false)}
        onSearch={searchUsers}
        onStartConversation={createConversation}
      />

      <aside
        className={`chat-sidebar ${
          mobileHasActive && !showSidebar ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="chat-sidebar-head">
          <div className="flex items-center gap-3">
            <Avatar
              name={user.name || user.email || 'You'}
              avatar={null}
              presence={presenceMap[user.id]}
            />
            <div>
              <p className="text-sm font-semibold text-[var(--text-main)]">
                {user.name || 'You'}
              </p>
              <p className="text-xs text-[var(--text-muted)]">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="chat-icon-button"
              onClick={() => setShowContacts(true)}
              aria-label="New conversation"
            >
              <MessageCirclePlus className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="chat-icon-button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              className="chat-icon-button"
              onClick={onSignOut}
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        <ConversationList
          currentUserId={user.id}
          conversations={conversations}
          activeConversationId={activeConversationId}
          onSelect={(conversationId) => {
            setActiveConversationId(conversationId)
            setShowSidebar(false)
          }}
          presenceMap={presenceMap}
        />
      </aside>

      <main
        className={`chat-main ${
          mobileHasActive && !showSidebar ? 'flex' : 'hidden md:flex'
        }`}
      >
        <header className="chat-main-head">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="chat-icon-button md:hidden"
              onClick={() => setShowSidebar(true)}
              aria-label="Back to chats"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            {!showSidebar && (
              <button
                type="button"
                className="chat-icon-button hidden md:inline-grid"
                onClick={() => setShowSidebar(true)}
                aria-label="Show sidebar"
              >
                <Menu className="h-4 w-4" />
              </button>
            )}
            <div>
              <p className="text-sm font-semibold text-[var(--text-main)]">
                {otherParticipants[0]?.name || 'Select a chat'}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                {otherParticipants[0]
                  ? presenceMap[otherParticipants[0].id]?.is_online
                    ? 'Online'
                    : 'Offline'
                  : 'No participant'}
              </p>
            </div>
          </div>

          {typingNames.length > 0 && (
            <p className="text-xs text-emerald-600 dark:text-emerald-400">
              {typingNames.join(', ')} typing...
            </p>
          )}
        </header>

        {loading ? (
          <div className="chat-status">Loading conversations...</div>
        ) : error ? (
          <div className="chat-status text-red-500">{error}</div>
        ) : (
          <>
            <MessageList
              currentUserId={user.id}
              messages={messages}
              participants={activeConversation?.participants ?? []}
              reads={reads}
            />
            <MessageComposer
              disabled={!activeConversationId}
              onTyping={() => {
                queueTyping().catch(() => {
                  // Best effort typing updates.
                })
              }}
              onSend={sendMessage}
            />
          </>
        )}
      </main>
    </div>
  )
}
