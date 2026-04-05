import { createFileRoute } from '@tanstack/react-router'

import { requireAuthUser } from '@/lib/server/auth'
import { getPresence, setPresence } from '@/lib/server/chat-store'

export const Route = createFileRoute('/api/presence')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = requireAuthUser(request)
          await setPresence(user.id)

          const url = new URL(request.url)
          const idsParam = url.searchParams.get('ids') ?? ''
          const ids = idsParam
            .split(',')
            .map((id) => id.trim())
            .filter(Boolean)

          if (!ids.includes(user.id)) {
            ids.push(user.id)
          }

          const statuses = await getPresence(ids)
          return Response.json({ statuses })
        } catch (error) {
          if (error instanceof Response) {
            return error
          }

          return Response.json(
            { error: 'Failed to fetch presence' },
            {
              status: 500,
            },
          )
        }
      },
      POST: async ({ request }) => {
        try {
          const user = requireAuthUser(request)
          const status = await setPresence(user.id)
          return Response.json({ status })
        } catch (error) {
          if (error instanceof Response) {
            return error
          }

          return Response.json(
            { error: 'Failed to update presence' },
            {
              status: 500,
            },
          )
        }
      },
    },
  },
})
