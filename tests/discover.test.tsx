import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { DiscoverPage } from '../src/pages/DiscoverPage'
import { api } from '../src/api/client'

vi.mock('../src/api/client', () => ({
  api: {
    listTools: vi.fn(),
    listConversations: vi.fn(),
    logout: vi.fn(),
  },
  setCsrfToken: vi.fn(),
}))

vi.mock('../src/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'u1', email: 'u@rankuno.com', display_name: 'User', role: 'staff' },
    loading: false,
    logout: vi.fn(),
    setUser: vi.fn(),
  }),
}))

describe('DiscoverPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.listConversations).mockResolvedValue([])
  })

  it('renders KB tool groups and navigates to /chat on row click', async () => {
    vi.mocked(api.listTools).mockResolvedValue([
      { id: 't1', name: 'Testing-RAG', slug: 'testing-rag', summary: 'RAG pipeline repo' },
      { id: 't2', name: 'GDrive Docs', slug: 'gdrive-docs', summary: 'Internal knowledge base' },
    ])

    render(
      <MemoryRouter initialEntries={['/discover']}>
        <Routes>
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/chat" element={<div>Chat Route</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('What are you trying to do?')).toBeInTheDocument()
    expect(await screen.findByText('Solve a technical problem')).toBeInTheDocument()
    expect(await screen.findByText('Find internal documentation')).toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(screen.getByText('Solve a technical problem'))
    await waitFor(() => {
      expect(screen.getByText('Chat Route')).toBeInTheDocument()
    })
  })

  it('keeps free-text input working when listTools fails', async () => {
    vi.mocked(api.listTools).mockRejectedValue(new Error('Network error'))

    render(
      <MemoryRouter initialEntries={['/discover']}>
        <Routes>
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/chat" element={<div>Chat Route</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      await screen.findByText(/Could not load knowledge base tools/i),
    ).toBeInTheDocument()

    const user = userEvent.setup()
    const input = screen.getByPlaceholderText('Describe your task...')
    await user.type(input, 'How do I deploy?')
    await user.click(screen.getByRole('button', { name: 'Ask' }))

    await waitFor(() => {
      expect(screen.getByText('Chat Route')).toBeInTheDocument()
    })
  })
})
