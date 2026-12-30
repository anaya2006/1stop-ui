import type { ConversationSummary } from '../api/types'

function fmtConversationDate(iso: string | null): string {
  if (!iso) return 'Conversation'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Conversation'
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

interface ChatSidebarProps {
  open: boolean
  onToggle: () => void
  onNewChat: () => void
  conversations: ConversationSummary[]
  currentConversationId: string | null
  onSelectConversation: (id: string) => void
  error: string | null
  disabled?: boolean
}

export function ChatSidebar({
  open,
  onToggle,
  onNewChat,
  conversations,
  currentConversationId,
  onSelectConversation,
  error,
  disabled = false,
}: ChatSidebarProps) {
  return (
    <aside
      className={`chat-sidebar${open ? ' chat-sidebar--expanded' : ''}`}
      aria-label="Conversation history"
    >
      <button
        type="button"
        className="chat-sidebar__toggle"
        onClick={onToggle}
        aria-label={open ? 'Collapse history' : 'Expand history'}
        title={open ? 'Collapse history' : 'Expand history'}
      >
        {open ? '«' : '»'}
      </button>
      <button
        type="button"
        className="chat-sidebar__new"
        onClick={onNewChat}
        disabled={disabled}
        aria-label="New chat"
        title="New chat"
      >
        <span className="chat-sidebar__icon">+</span>
        {open && <span className="chat-sidebar__label">New chat</span>}
      </button>
      {!open && (
        <button
          type="button"
          className="chat-sidebar__item"
          onClick={onToggle}
          aria-label="Open conversation history"
          title="Conversation history"
        >
          <span className="chat-sidebar__icon" aria-hidden="true">💬</span>
        </button>
      )}
      {open && error !== null && (
        <p className="form-error chat-sidebar__error">{error}</p>
      )}
      {open && conversations.length === 0 && error === null && (
        <p className="chat-history__empty">No past conversations yet.</p>
      )}
      {open && conversations.length > 0 && (
        <ul className="chat-sidebar__list">
          {conversations.map((c) => {
            const label = fmtConversationDate(c.last_message_at ?? c.created_at)
            return (
              <li key={c.id}>
                <button
                  type="button"
                  className={`chat-sidebar__item${c.id === currentConversationId ? ' active' : ''}`}
                  onClick={() => onSelectConversation(c.id)}
                  disabled={disabled}
                  aria-label={label}
                  title={label}
                >
                  <span className="chat-sidebar__icon" aria-hidden="true">💬</span>
                  <span className="chat-sidebar__label">{label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </aside>
  )
}
