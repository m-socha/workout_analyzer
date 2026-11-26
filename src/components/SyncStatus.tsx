import { useEffect, useState } from 'react'

interface Props {
  loading: boolean
  error: string | null
  fetchedAt: number | null
  onReload: () => void
}

function age(fetchedAt: number, now: number): string {
  const mins = Math.floor((now - fetchedAt) / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export function SyncStatus({ loading, error, fetchedAt, onReload }: Props) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])

  const state = loading ? 'syncing' : error ? 'stale' : 'live'
  const text = loading
    ? 'SYNCING GOOGLE-SHEETS…'
    : error
      ? `OFFLINE · ${fetchedAt ? `CACHED ${age(fetchedAt, now).toUpperCase()}` : 'NO DATA'}`
      : `SRC GOOGLE-SHEETS · ${fetchedAt ? age(fetchedAt, now).toUpperCase() : 'LIVE'}`

  return (
    <div className={`sync sync--${state}`}>
      <span className="sync__dot" aria-hidden="true" />
      <span role="status" title={error ?? undefined}>
        {text}
      </span>
      <button type="button" className="ghost-button" onClick={onReload} disabled={loading}>
        REFRESH
      </button>
    </div>
  )
}
