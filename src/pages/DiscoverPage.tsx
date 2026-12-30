import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import type { ConversationSummary, ToolRow } from '../api/types'
import { ChatSidebar } from '../components/ChatSidebar'
import { NavBar } from '../components/NavBar'

interface TaskGroup {
  key: string
  icon: string
  title: string
  description: string
  tools: ToolRow[]
}

const CATEGORY_RULES: Array<{
  key: string
  icon: string
  title: string
  keywords: RegExp
}> = [
  {
    key: 'visibility',
    icon: '🌐',
    title: 'Improve website visibility',
    keywords: /\b(seo|geo|search|rank|visibility|traffic|marketing)\b/i,
  },
  {
    key: 'analytics',
    icon: '📊',
    title: 'Analyse data and reports',
    keywords: /\b(analytic|report|metric|data|dashboard|bi|sheet|csv)\b/i,
  },
  {
    key: 'technical',
    icon: '💻',
    title: 'Solve a technical problem',
    keywords: /\b(api|code|rag|react|python|dev|debug|sdk|repo|github|tech|engine)\b/i,
  },
  {
    key: 'docs',
    icon: '📄',
    title: 'Find internal documentation',
    keywords: /\b(doc|drive|guide|kb|knowledge|policy|manual|wiki|brightnest)\b/i,
  },
  {
    key: 'workflow',
    icon: '⚙️',
    title: 'Understand a workflow',
    keywords: /\b(workflow|process|automation|sync|job|pipeline|ops)\b/i,
  },
]

function buildTaskGroups(tools: ToolRow[]): TaskGroup[] {
  const buckets = new Map<string, { icon: string; title: string; tools: ToolRow[] }>()

  for (const tool of tools) {
    const haystack = `${tool.name} ${tool.slug} ${tool.summary ?? ''}`
    const matched = CATEGORY_RULES.find((r) => r.keywords.test(haystack))
    const key = matched ? matched.key : 'general'
    const icon = matched ? matched.icon : '🧰'
    const title = matched ? matched.title : `Explore ${tool.name}`
    const existing = buckets.get(key)
    if (existing) {
      existing.tools.push(tool)
    } else {
      buckets.set(key, { icon, title, tools: [tool] })
    }
  }

  return Array.from(buckets.entries()).map(([key, val]) => {
    const names = val.tools.map((t) => t.name).join(', ')
    const firstSummary = val.tools.find((t) => t.summary)?.summary
    const description = firstSummary
      ? `${names} — ${firstSummary}`
      : `Explore resources for ${names}.`
    return {
      key,
      icon: val.icon,
      title: val.title,
      description,
      tools: val.tools,
    }
  })
}

export function DiscoverPage() {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [conversations, setConversations] = useState<ConversationSummary[]>([])
  const [historyError, setHistoryError] = useState<string | null>(null)

  const [tools, setTools] = useState<ToolRow[]>([])
  const [toolsLoading, setToolsLoading] = useState(true)
  const [toolsError, setToolsError] = useState<string | null>(null)

  const [taskInput, setTaskInput] = useState('')
  const [navigating, setNavigating] = useState(false)

  useEffect(() => {
    let active = true
    api
      .listTools()
      .then((list) => {
        if (active) {
          setTools(list)
          setToolsError(null)
        }
      })
      .catch(() => {
        if (active) setToolsError('Could not load knowledge base tools.')
      })
      .finally(() => {
        if (active) setToolsLoading(false)
      })

    api
      .listConversations()
      .then((list) => {
        if (active) {
          setConversations(list)
          setHistoryError(null)
        }
      })
      .catch(() => {
        if (active) setHistoryError('Failed to load history.')
      })

    return () => {
      active = false
    }
  }, [])

  const taskGroups = useMemo(() => buildTaskGroups(tools), [tools])

  function handleSelectGroup(group: TaskGroup) {
    if (navigating) return
    setNavigating(true)
    const toolNames = group.tools.map((t) => t.name).join(', ')
    const prompt = `I want to ${group.title.toLowerCase()}. Which resources or tools (${toolNames}) can help?`
    const singleToolId = group.tools.length === 1 ? group.tools[0].id : null
    void navigate('/chat', {
      state: { initialPrompt: prompt, toolId: singleToolId },
    })
  }

  function handleSubmitTask(e: FormEvent) {
    e.preventDefault()
    const trimmed = taskInput.trim()
    if (!trimmed || navigating) return
    setNavigating(true)
    void navigate('/chat', { state: { initialPrompt: trimmed } })
  }

  return (
    <div className="page-shell page-shell--fixed">
      <NavBar />
      <div className="chat-layout">
        <ChatSidebar
          open={sidebarOpen}
          onToggle={() => setSidebarOpen((o) => !o)}
          onNewChat={() => {
            if (!navigating) {
              setNavigating(true)
              void navigate('/chat')
            }
          }}
          conversations={conversations}
          currentConversationId={null}
          onSelectConversation={(id) => {
            if (!navigating) {
              setNavigating(true)
              void navigate('/chat', { state: { conversationId: id } })
            }
          }}
          error={historyError}
          disabled={navigating}
        />
        <main className="discover-page">
          <div className="discover-container">
            <header className="discover-header">
              <h1 className="discover-header__title">What are you trying to do?</h1>
              <p className="discover-header__subtitle">
                Choose a task and I&apos;ll help you find the right resources.
              </p>
            </header>

            <section className="discover-list" aria-label="Task categories">
              {toolsLoading && (
                <>
                  <div className="discover-skeleton" aria-hidden="true" />
                  <div className="discover-skeleton" aria-hidden="true" />
                  <div className="discover-skeleton" aria-hidden="true" />
                </>
              )}

              {!toolsLoading && toolsError !== null && (
                <p className="discover-status" role="status">
                  {toolsError} You can still describe your task below.
                </p>
              )}

              {!toolsLoading && toolsError === null && taskGroups.length === 0 && (
                <p className="discover-status" role="status">
                  No tools are indexed yet. Describe your task below to ask the assistant.
                </p>
              )}

              {!toolsLoading &&
                taskGroups.map((group) => (
                  <button
                    key={group.key}
                    type="button"
                    className="discover-row"
                    onClick={() => handleSelectGroup(group)}
                    disabled={navigating}
                  >
                    <span className="discover-row__icon" aria-hidden="true">
                      {group.icon}
                    </span>
                    <span className="discover-row__body">
                      <span className="discover-row__title">{group.title}</span>
                      <span className="discover-row__desc">{group.description}</span>
                    </span>
                    <span className="discover-row__arrow" aria-hidden="true">
                      →
                    </span>
                  </button>
                ))}

              <button
                type="button"
                className="discover-row"
                onClick={() => inputRef.current?.focus()}
                disabled={navigating}
              >
                <span className="discover-row__icon" aria-hidden="true">
                  ❓
                </span>
                <span className="discover-row__body">
                  <span className="discover-row__title">Something else</span>
                  <span className="discover-row__desc">
                    Describe your requirement in your own words.
                  </span>
                </span>
                <span className="discover-row__arrow" aria-hidden="true">
                  →
                </span>
              </button>
            </section>

            <form className="discover-ask" onSubmit={handleSubmitTask}>
              <label htmlFor="discover-task-input" className="discover-ask__label">
                Or just ask the assistant
              </label>
              <div className="discover-ask__row">
                <input
                  ref={inputRef}
                  id="discover-task-input"
                  type="text"
                  className="form-input discover-ask__input"
                  placeholder="Describe your task..."
                  value={taskInput}
                  onChange={(e) => setTaskInput(e.target.value)}
                  disabled={navigating}
                />
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={navigating || taskInput.trim().length === 0}
                >
                  Ask
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  )
}
