export type AuthUser = {
  id: string
  email: string | null
  name: string | null
}

function decodeJwtPart(value: string) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const pad = normalized.length % 4
  const withPad = pad ? `${normalized}${'='.repeat(4 - pad)}` : normalized
  return Buffer.from(withPad, 'base64').toString('utf8')
}

export function getAuthUserFromRequest(request: Request): AuthUser | null {
  const authorization = request.headers.get('authorization')
  if (!authorization?.startsWith('Bearer ')) {
    return null
  }

  const token = authorization.slice('Bearer '.length).trim()
  const parts = token.split('.')
  if (parts.length < 2) {
    return null
  }

  try {
    const payload = JSON.parse(decodeJwtPart(parts[1])) as {
      sub?: string
      email?: string
      user_metadata?: Record<string, unknown>
    }

    if (!payload.sub) {
      return null
    }

    const fullName = payload.user_metadata?.full_name
    const userName = typeof fullName === 'string' ? fullName : null

    return {
      id: payload.sub,
      email: payload.email ?? null,
      name: userName,
    }
  } catch {
    return null
  }
}

export function requireAuthUser(request: Request): AuthUser {
  const user = getAuthUserFromRequest(request)
  if (!user) {
    throw new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: {
        'Content-Type': 'application/json',
      },
    })
  }

  return user
}
