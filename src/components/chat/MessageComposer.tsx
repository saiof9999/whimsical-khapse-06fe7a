import { useState } from 'react'
import { Send } from 'lucide-react'

type MessageComposerProps = {
  disabled?: boolean
  onTyping: () => void
  onSend: (message: string) => Promise<void>
}

export function MessageComposer({
  disabled,
  onTyping,
  onSend,
}: MessageComposerProps) {
  const [value, setValue] = useState('')
  const [sending, setSending] = useState(false)

  const canSend = value.trim().length > 0 && !disabled && !sending

  return (
    <form
      className="sticky bottom-0 border-t border-[var(--border-main)] bg-[var(--surface-main)]/90 p-3 backdrop-blur md:p-4"
      onSubmit={async (event) => {
        event.preventDefault()
        if (!canSend) {
          return
        }

        const content = value
        setValue('')
        setSending(true)

        try {
          await onSend(content)
        } finally {
          setSending(false)
        }
      }}
    >
      <div className="mx-auto flex max-w-4xl items-center gap-2 rounded-2xl border border-[var(--border-main)] bg-[var(--surface-soft)] px-2 py-2">
        <input
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            onTyping()
          }}
          placeholder="Type a message"
          disabled={disabled || sending}
          className="h-10 flex-1 rounded-xl bg-transparent px-3 text-sm text-[var(--text-main)] outline-none placeholder:text-[var(--text-muted)]"
        />
        <button
          type="submit"
          disabled={!canSend}
          className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500 text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </form>
  )
}
