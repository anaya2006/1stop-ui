import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AdminOverviewPage } from '../src/pages/admin/AdminOverviewPage'
import { api } from '../src/api/client'

vi.mock('../src/api/client', () => ({
  api: {
    adminSources: vi.fn(),
    listQuarantine: vi.fn(),
    adminCards: vi.fn(),
    adminSpend: vi.fn(),
    logout: vi.fn(),
  },
  setCsrfToken: vi.fn(),
}))

vi.mock('../src/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'a1', email: 'admin@rankuno.com', display_name: 'Admin User', role: 'admin' },
    loading: false,
    logout: vi.fn(),
    setUser: vi.fn(),
  }),
}))

describe('AdminOverviewPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders greeting, summary cards, and widgets with live data', async () => {
    vi.mocked(api.adminSources).mockResolvedValue([
      {
        id: 's1',
        tool_id: 't1',
        tool_name: 'Repo Tool',
        kind: 'github_repo',
        locator: { repo: 'org/repo' },
        last_revision: 'abc',
        last_synced_at: '2026-12-29T10:00:00Z',
        status: 'active',
        status_detail: null,
      },
    ])
    vi.mocked(api.listQuarantine).mockResolvedValue([])
    vi.mocked(api.adminCards).mockResolvedValue([])
    vi.mocked(api.adminSpend).mockResolvedValue({
      rows: [],
      guard: {
        day_spent_usd: 0,
        month_spent_usd: 0,
        day_cap_usd: 1,
        month_cap_usd: 10,
        kill_switch: false,
      },
    })

    render(
      <MemoryRouter initialEntries={['/admin/overview']}>
        <AdminOverviewPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Welcome back, Admin User')).toBeInTheDocument()
    expect(await screen.findByText('Connected repositories')).toBeInTheDocument()
    expect(await screen.findByText('0 failed syncs')).toBeInTheDocument()
    expect(await screen.findByText('No LLM spend recorded in this period.')).toBeInTheDocument()
  })
})
