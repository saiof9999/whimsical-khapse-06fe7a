import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/chat')({
  server: {
    handlers: {
      POST: async () =>
        Response.json(
          {
            error: 'Deprecated endpoint. Use /api/conversations and /api/messages.',
          },
          {
            status: 410,
          },
        ),
    },
  },
})
