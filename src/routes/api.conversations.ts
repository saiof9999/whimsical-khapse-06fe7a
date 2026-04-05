import { createFileRoute } from '@tanstack/react-router'

import { requireAuthUser } from '@/lib/server/auth'
import {
  createConversation,
  listConversations,
  setPresence,
} from '@/lib/server/chat-store'

export const Route = createFileRoute('/api/conversations')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = requireAuthUser(request)
          await setPresence(user.id)
          const conversations = await listConversations(user.id)
          return Response.json({ conversations })
        } catch (error) {
          if (error instanceof Response) {
            return error
          }

          return Response.json(
            { error: 'Failed to fetch conversations' },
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
            participant_id?: string
          }

          if (!body.participant_id) {
            return Response.json(
              { error: 'participant_id is required' },
              {
                status: 400,
              },
            )
          }

          const conversation = await createConversation(user.id, body.participant_id)
          const conversations = await listConversations(user.id)
          const summary = conversations.find(
            (entry) => entry.conversation.id === conversation.id,
          )

          return Response.json({ conversation: summary ?? null })
        } catch (error) {
          if (error instanceof Response) {
            return error
          }

          return Response.json(
            {
              error:
                error instanceof Error
                  ? error.message
                  : 'Failed to create conversation',
            },
            {
              status: 400,
            },
          )
        }
      },
    },
  },
})
