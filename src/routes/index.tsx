import { createFileRoute } from '@tanstack/react-router'

import { useAuth } from '@/hooks/useAuth'
import { ChatPage } from '@/pages/ChatPage'
import { LoginPage } from '@/pages/LoginPage'

function Home() {
  const { user, loading, error, notice, signIn, signUp, signOut } = useAuth()

  if (loading) {
    return <div className="chat-status-screen">Loading session...</div>
  }

  if (!user) {
    return (
      <LoginPage
        busy={loading}
        error={error}
        notice={notice}
        onSignIn={signIn}
        onSignUp={signUp}
      />
    )
  }

  return <ChatPage user={user} onSignOut={signOut} />
}

export const Route = createFileRoute('/')({
  component: Home,
})
