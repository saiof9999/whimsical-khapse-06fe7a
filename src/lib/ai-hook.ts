// Legacy file kept for template compatibility.
export type ChatMessages = never[]

export function useAIChat() {
  return {
    messages: [] as ChatMessages,
    sendMessage: (_message: string) => {},
    isLoading: false,
    stop: () => {},
  }
}
