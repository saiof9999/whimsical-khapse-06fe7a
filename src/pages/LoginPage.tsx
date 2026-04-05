import { useState } from 'react'
import { Loader2, LogIn, UserPlus } from 'lucide-react'

type LoginPageProps = {
  busy?: boolean
  error?: string | null
  notice?: string | null
  onSignIn: (email: string, password: string) => Promise<void>
  onSignUp: (name: string, email: string, password: string) => Promise<void>
}

export function LoginPage({
  busy,
  error,
  notice,
  onSignIn,
  onSignUp,
}: LoginPageProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  return (
    <div className="chat-auth-layout">
      <div className="chat-auth-card">
        <p className="chat-kicker">Netlify Realtime Messenger</p>
        <h1 className="chat-auth-title">WhatsApp-style chat</h1>
        <p className="chat-auth-subtitle">
          Sign in to message users instantly with typing, presence, and read receipts.
        </p>

        <div className="chat-mode-switch">
          <button
            type="button"
            className={mode === 'signin' ? 'active' : ''}
            onClick={() => setMode('signin')}
          >
            Sign in
          </button>
          <button
            type="button"
            className={mode === 'signup' ? 'active' : ''}
            onClick={() => setMode('signup')}
          >
            Sign up
          </button>
        </div>

        <form
          className="space-y-3"
          onSubmit={async (event) => {
            event.preventDefault()
            if (submitting || busy) {
              return
            }

            setSubmitting(true)

            try {
              if (mode === 'signup') {
                await onSignUp(name.trim(), email.trim(), password)
              } else {
                await onSignIn(email.trim(), password)
              }
            } finally {
              setSubmitting(false)
            }
          }}
        >
          {mode === 'signup' && (
            <input
              required
              minLength={2}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Name"
              className="chat-input"
            />
          )}
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email"
            className="chat-input"
          />
          <input
            required
            type="password"
            minLength={6}
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            className="chat-input"
          />
          <button
            type="submit"
            disabled={submitting || busy}
            className="chat-submit"
          >
            {submitting || busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : mode === 'signup' ? (
              <UserPlus className="h-4 w-4" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            <span>{mode === 'signup' ? 'Create account' : 'Sign in'}</span>
          </button>
        </form>

        {notice && <p className="chat-notice">{notice}</p>}
        {error && <p className="chat-error">{error}</p>}
      </div>
    </div>
  )
}
