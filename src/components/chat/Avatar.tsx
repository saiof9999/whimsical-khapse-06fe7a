import type { PresenceState } from '@/lib/chat-types'

type AvatarProps = {
  name: string
  avatar?: string | null
  presence?: PresenceState
  size?: 'sm' | 'md' | 'lg'
}

const sizeClass = {
  sm: 'h-9 w-9 text-sm',
  md: 'h-11 w-11 text-base',
  lg: 'h-14 w-14 text-lg',
}

export function Avatar({ name, avatar, presence, size = 'md' }: AvatarProps) {
  const initial = name.trim().charAt(0).toUpperCase() || '?'

  return (
    <div className="relative shrink-0">
      {avatar ? (
        <img
          src={avatar}
          alt={name}
          className={`rounded-full object-cover ring-2 ring-white/70 dark:ring-black/40 ${sizeClass[size]}`}
        />
      ) : (
        <div
          className={`rounded-full bg-[var(--bubble-own)] text-[var(--text-main)] grid place-items-center font-semibold ${sizeClass[size]}`}
        >
          {initial}
        </div>
      )}
      {presence && (
        <span
          className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[var(--surface-main)] ${presence.is_online ? 'bg-emerald-500' : 'bg-zinc-400'}`}
        />
      )}
    </div>
  )
}
