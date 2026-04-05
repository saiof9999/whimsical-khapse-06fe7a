import { useCallback, useEffect, useState } from 'react'
import {
  AuthError,
  getUser,
  handleAuthCallback,
  login,
  logout,
  onAuthChange,
  signup,
} from '@netlify/identity'

import { authedFetch } from '@/lib/http'

export type AuthUser = {
  id: string
  email: string | null
  name: string | null
}

function normalizeError(error: unknown) {
  if (error instanceof AuthError) {
    return error.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Something went wrong'
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const refreshUser = useCallback(async () => {
    const identityUser = await getUser()

    if (!identityUser) {
      setUser(null)
      return null
    }

    const mapped: AuthUser = {
      id: identityUser.id,
      email: identityUser.email ?? null,
      name: identityUser.name ?? null,
    }

    setUser(mapped)
    return mapped
  }, [])

  useEffect(() => {
    let active = true

    const bootstrap = async () => {
      try {
        await handleAuthCallback()
        if (!active) return

        const current = await refreshUser()
        if (current) {
          await authedFetch('/api/users', {
            method: 'POST',
            body: JSON.stringify({
              name: current.name || current.email?.split('@')[0] || 'User',
            }),
          })
        }
      } catch (err) {
        if (active) {
          setError(normalizeError(err))
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    bootstrap()

    const unsubscribe = onAuthChange(async (_event) => {
      await refreshUser()
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [refreshUser])

  const signIn = useCallback(async (email: string, password: string) => {
    setError(null)
    setNotice(null)

    try {
      await login(email, password)
      const current = await refreshUser()
      if (current) {
        await authedFetch('/api/users', {
          method: 'POST',
          body: JSON.stringify({
            name: current.name || current.email?.split('@')[0] || 'User',
          }),
        })
      }
    } catch (err) {
      setError(normalizeError(err))
      throw err
    }
  }, [refreshUser])

  const signUp = useCallback(
    async (name: string, email: string, password: string) => {
      setError(null)
      setNotice(null)

      try {
        const newUser = await signup(email, password, {
          full_name: name,
        })

        if (!newUser.emailVerified) {
          setNotice('Check inbox to verify the account, then sign in.')
          return
        }

        const current = await refreshUser()
        if (current) {
          await authedFetch('/api/users', {
            method: 'POST',
            body: JSON.stringify({
              name,
            }),
          })
        }
      } catch (err) {
        setError(normalizeError(err))
        throw err
      }
    },
    [refreshUser],
  )

  const signOut = useCallback(async () => {
    setError(null)
    setNotice(null)
    await logout()
    setUser(null)
  }, [])

  return {
    user,
    loading,
    error,
    notice,
    signIn,
    signUp,
    signOut,
  }
}
