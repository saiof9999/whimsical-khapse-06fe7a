import { createFileRoute } from '@tanstack/react-router'

import { requireAuthUser } from '@/lib/server/auth'
import {
  getConversationReadStates,
  listMessages,
  markConversationRead,
  sendMessage,
  setPresence,
  setTypingState,
} from '@/lib/server/chat-store'

export const Route = createFileRoute('/api/messages')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = requireAuthUser(request)
          await setPresence(user.id)

          const url = new URL(request.url)
          const conversationId = url.searchParams.get('conversation_id')
          const since = url.searchParams.get('since') ?? undefined

          if (!conversationId) {
            return Response.json(
              { error: 'conversation_id is required' },
              {
                status: 400,
              },
            )
          }

          const messages = await listMessages(conversationId, since)
          const reads = await getConversationReadStates(conversationId)

          return Response.json({
            messages,
            reads,
          })
        } catch (error) {
          if (error instanceof Response) {
            return error
          }

          return Response.json(
            { error: 'Failed to fetch messages' },
            {
              status: 500,
            },
          )
        }
      },
      POST: async ({ request }) => {
        try {
          const user = requireAuthUser(request)
          await setPresence(user.id)

          const body = (await request.json()) as {
            conversation_id?: string
            content?: string
          }

          const conversationId = body.conversation_id
          const content = body.content?.trim()

          if (!conversationId || !content) {
            return Response.json(
              { error: 'conversation_id and content are required' },
              {
                status: 400,
              },
            )
          }

          const message = await sendMessage({
            conversationId,
            senderId: user.id,
            content,
          })

          await setTypingState({
            conversationId,
            userId: user.id,
            isTyping: false,
          })

          return Response.json({ message })
        } catch (error) {
          if (error instanceof Response) {
            return error
          }

          return Response.json(
            {
              error:
                error instanceof Error ? error.message : 'Failed to send message',
            },
            {
              status: 400,
            },
          )
        }
      },
      PATCH: async ({ request }) => {
        try {
          const user = requireAuthUser(request)
          const body = (await request.json()) as {
            conversation_id?: string
          }

          if (!body.conversation_id) {
            return Response.json(
              { error: 'conversation_id is required' },
              {
                status: 400,
              },
            )
          }

          const state = await markConversationRead(body.conversation_id, user.id)
          return Response.json({ read: state })
        } catch (error) {
          if (error instanceof Response) {
            return error
          }

          return Response.json(
            { error: 'Failed to update read state' },
            {
              status: 500,
            },
          )
        }
      },
    },
  },
})
