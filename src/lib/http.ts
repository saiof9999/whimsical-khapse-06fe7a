function readCookie(name: string) {
  if (typeof document === 'undefined') {
    return null
  }

  const match = document.cookie.match(
    new RegExp(`(?:^|; )${name.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}=([^;]*)`),
  )

  return match ? decodeURIComponent(match[1]) : null
}

export function getAuthToken() {
  return readCookie('nf_jwt')
}

export async function authedFetch(path: string, init?: RequestInit) {
  const token = getAuthToken()

  if (!token) {
    throw new Error('Not authenticated')
  }

  const headers = new Headers(init?.headers)
  headers.set('Authorization', `Bearer ${token}`)

  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(path, {
    ...init,
    headers,
  })

  if (!response.ok) {
    const body = await response.json().catch(() => ({
      error: 'Request failed',
    }))

    throw new Error(body.error ?? 'Request failed')
  }

  return response
}
