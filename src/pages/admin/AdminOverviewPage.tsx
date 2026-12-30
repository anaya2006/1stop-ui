import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api/client'
import type { CardListItem, QuarantineItem, SourceStatus, SpendResponse } from '../../api/types'
import { NavBar } from '../../components/NavBar'
import { SpendChart } from '../../components/SpendChart'
import { useAuth } from '../../hooks/useAuth'

function fmtTime(iso: string | null): string {
  if (!iso) return 'Never'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function AdminOverviewPage() {
  const { user } = useAuth()

  const [sources, setSources] = useState<SourceStatus[]>([])
  const [sourcesLoading, setSourcesLoading] = useState(true)
  const [sourcesError, setSourcesError] = useState<string | null>(null)

  const [quarantine, setQuarantine] = useState<QuarantineItem[]>([])
  const [quarantineLoading, setQuarantineLoading] = useState(true)
  const [quarantineError, setQuarantineError] = useState<string | null>(null)

  const [cards, setCards] = useState<CardListItem[]>([])
  const [cardsLoading, setCardsLoading] = useState(true)
  const [cardsError, setCardsError] = useState<string | null>(null)

  const [spendDays, setSpendDays] = useState<7 | 30>(7)
  const [spend, setSpend] = useState<SpendResponse | null>(null)
  const [spendLoading, setSpendLoading] = useState(true)
  const [spendError, setSpendError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    api
      .adminSources()
      .then((data) => {
        if (active) setSources(data)
      })
      .catch(() => {
        if (active) setSourcesError('Failed to load sources.')
      })
      .finally(() => {
        if (active) setSourcesLoading(false)
      })

    api
      .listQuarantine(true)
      .then((data) => {
        if (active) setQuarantine(data)
      })
      .catch(() => {
        if (active) setQuarantineError('Failed to load quarantine.')
      })
      .finally(() => {
        if (active) setQuarantineLoading(false)
      })

    api
      .adminCards()
      .then((data) => {
        if (active) setCards(data)
      })
      .catch(() => {
        if (active) setCardsError('Failed to load review queue.')
      })
      .finally(() => {
        if (active) setCardsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    setSpendLoading(true)
    setSpendError(null)
    api
      .adminSpend(spendDays)
      .then((data) => {
        if (active) setSpend(data)
      })
      .catch(() => {
        if (active) setSpendError('Failed to load spend data.')
      })
      .finally(() => {
        if (active) setSpendLoading(false)
      })
    return () => {
      active = false
    }
  }, [spendDays])

  const failedSources = sources.filter((s) => s.status === 'error')
  const lastSync = sources
    .map((s) => s.last_synced_at)
    .filter((d): d is string => d !== null)
    .sort()
    .pop() ?? null

  const pendingCards = cards.filter(
    (c) => c.state === 'draft' || c.state === 'in_review',
  )

  const displayName = user?.display_name || user?.email || 'Admin'

  return (
    <div className="page-shell page-shell--fixed">
      <NavBar />
      <main className="admin-overview-main">
        <header className="admin-overview-header">
          <h1 className="admin-overview-header__title">Welcome back, {displayName}</h1>
        </header>
        <section className="admin-overview-cards" aria-label="Summary metrics">
          <div className="admin-overview-card">
            <div className="admin-overview-card__top">
              <span className="admin-overview-card__icon" aria-hidden="true">🔌</span>
              <span className="admin-overview-card__label">Sources</span>
            </div>
            <span className="admin-overview-card__value">
              {sourcesLoading ? '…' : sourcesError ? '—' : sources.length}
            </span>
            <span className="admin-overview-card__desc">Connected repositories</span>
            <Link to="/admin/sync" className="admin-overview-card__link">
              View →
            </Link>
          </div>

          <div className="admin-overview-card">
            <div className="admin-overview-card__top">
              <span className="admin-overview-card__icon" aria-hidden="true">🔄</span>
              <span className="admin-overview-card__label">Synchronisation</span>
            </div>
            <span className="admin-overview-card__value">
              {sourcesLoading ? '…' : sourcesError ? '—' : fmtTime(lastSync)}
            </span>
            <span className="admin-overview-card__desc">
              {sourcesLoading
                ? 'Checking…'
                : `${failedSources.length} failed sync${failedSources.length === 1 ? '' : 's'}`}
            </span>
            <Link to="/admin/sync" className="admin-overview-card__link">
              View →
            </Link>
          </div>

          <div className="admin-overview-card">
            <div className="admin-overview-card__top">
              <span className="admin-overview-card__icon" aria-hidden="true">🛡️</span>
              <span className="admin-overview-card__label">Quarantine</span>
            </div>
            <span className="admin-overview-card__value">
              {quarantineLoading ? '…' : quarantineError ? '—' : quarantine.length}
            </span>
            <span className="admin-overview-card__desc">Items awaiting review</span>
            <Link to="/admin/quarantine" className="admin-overview-card__link">
              View →
            </Link>
          </div>
        </section>

        <section className="admin-overview-grid">
          <div className="admin-overview-panel">
            <div className="admin-overview-panel__header">
              <h2>
                Spend
                {!spendLoading && !spendError && spend && (
                  <span className="admin-overview-spend-total">
                    {' '}
                    — ${spend.rows.reduce((sum, r) => sum + r.cost_usd, 0).toFixed(4)} USD
                  </span>
                )}
              </h2>
              <div className="admin-overview-spend-toggle" role="group" aria-label="Spend period">
                <button
                  type="button"
                  className={`btn btn--sm ${spendDays === 7 ? 'btn--primary' : 'btn--secondary'}`}
                  onClick={() => setSpendDays(7)}
                >
                  7 days
                </button>
                <button
                  type="button"
                  className={`btn btn--sm ${spendDays === 30 ? 'btn--primary' : 'btn--secondary'}`}
                  onClick={() => setSpendDays(30)}
                >
                  30 days
                </button>
              </div>
            </div>
            {spendLoading && <p className="admin-overview-muted">Loading…</p>}
            {!spendLoading && spendError && <p className="form-error">{spendError}</p>}
            {!spendLoading && !spendError && spend && spend.rows.length === 0 && (
              <p className="admin-overview-muted">No LLM spend recorded in this period.</p>
            )}
            {!spendLoading && !spendError && spend && spend.rows.length > 0 && (
              <SpendChart rows={spend.rows} />
            )}
          </div>

          <div className="admin-overview-panel">
            <div className="admin-overview-panel__header">
              <h2>Review queue</h2>
            </div>
            {(quarantineLoading || cardsLoading) && (
              <p className="admin-overview-muted">Loading…</p>
            )}
            {!quarantineLoading && quarantineError && (
              <p className="form-error">{quarantineError}</p>
            )}
            {!cardsLoading && cardsError && <p className="form-error">{cardsError}</p>}
            {!quarantineLoading &&
              !cardsLoading &&
              quarantine.length === 0 &&
              pendingCards.length === 0 && (
                <p className="admin-overview-muted">No items awaiting review.</p>
              )}
            {(!quarantineLoading || !cardsLoading) &&
              (quarantine.length > 0 || pendingCards.length > 0) && (
                <ul className="admin-overview-list">
                  {quarantine.slice(0, 5).map((q) => (
                    <li key={q.id} className="admin-overview-list__item">
                      <Link to="/admin/quarantine">{q.path}</Link>
                      <span className="admin-overview-muted">Quarantined</span>
                    </li>
                  ))}
                  {pendingCards.slice(0, 5).map((c) => (
                    <li key={c.tool_id} className="admin-overview-list__item">
                      <Link to={`/admin/cards/${c.tool_id}`}>{c.name}</Link>
                      <span className="admin-overview-muted">{c.state}</span>
                    </li>
                  ))}
                </ul>
              )}
          </div>

          <div className="admin-overview-panel">
            <div className="admin-overview-panel__header">
              <h2>Source health</h2>
              <Link to="/admin/sync" className="admin-overview-panel__link">
                Manage
              </Link>
            </div>
            {sourcesLoading && <p className="admin-overview-muted">Loading…</p>}
            {!sourcesLoading && sourcesError && <p className="form-error">{sourcesError}</p>}
            {!sourcesLoading && !sourcesError && sources.length === 0 && (
              <p className="admin-overview-muted">No sources configured.</p>
            )}
            {!sourcesLoading && !sourcesError && sources.length > 0 && (
              <ul className="admin-overview-list">
                {sources.map((s) => (
                  <li key={s.id} className="admin-overview-list__item">
                    <span>{s.kind}</span>
                    <span className="admin-overview-muted">{s.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
