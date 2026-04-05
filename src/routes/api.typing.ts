import { createFileRoute } from '@tanstack/react-router'

import { requireAuthUser } from '@/lib/server/auth'
import { getTypingUsers, setTypingState } from '@/lib/server/chat-store'

export const Route = createFileRoute('/api/typing')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = requireAuthUser(request)
          const url = new URL(request.url)
          const conversationId = url.searchParams.get('conversation_id')

          if (!conversationId) {
            return Response.json(
              { error: 'conversation_id is required' },
              {
                status: 400,
              },
            )
          }

          const typingUserIds = await getTypingUsers(conversationId, user.id)

          return Response.json({ typing_user_ids: typingUserIds })
        } catch (error) {
          if (error instanceof Response) {
            return error
          }

          return Response.json(
            { error: 'Failed to fetch typing state' },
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
            conversation_id?: string
            is_typing?: boolean
          }

          if (!body.conversation_id) {
            return Response.json(
              { error: 'conversation_id is required' },
              {
                status: 400,
              },
            )
          }

          await setTypingState({
            conversationId: body.conversation_id,
            userId: user.id,
            isTyping: Boolean(body.is_typing),
          })

          return Response.json({ ok: true })
        } catch (error) {
          if (error instanceof Response) {
            return error
          }

          return Response.json(
            { error: 'Failed to update typing state' },
            {
              status: 500,
            },
          )
        }
      },
    },
  },
})
