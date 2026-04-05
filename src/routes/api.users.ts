import { createFileRoute } from '@tanstack/react-router'

import { requireAuthUser } from '@/lib/server/auth'
import { ensureUserProfile, searchUsers } from '@/lib/server/chat-store'

export const Route = createFileRoute('/api/users')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = requireAuthUser(request)
          const url = new URL(request.url)
          const query = url.searchParams.get('q') ?? ''
          const users = await searchUsers(query, user.id)

          return Response.json({ users })
        } catch (error) {
          if (error instanceof Response) {
            return error
          }

          return Response.json(
            { error: 'Failed to fetch users' },
            {
              status: 500,
            },
          )
        }
      },
      POST: async ({ request }) => {
        try {
          const user = requireAuthUser(request)
          const body = (await request.json()) as {
            name?: string
            avatar?: string | null
          }

          const profile = await ensureUserProfile({
            id: user.id,
            name: body.name?.trim() || user.name || user.email || 'New user',
            avatar: body.avatar ?? null,
            email: user.email,
          })

          return Response.json({ user: profile })
        } catch (error) {
          if (error instanceof Response) {
            return error
          }

          return Response.json(
            { error: 'Failed to save user profile' },
            {
              status: 500,
            },
          )
        }
      },
    },
  },
})
