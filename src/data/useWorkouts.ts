import { useEffect, useMemo, useState } from 'react'
import { buildModel, type Model } from './model'
import { fetchSnapshot, readCachedSnapshot, writeCachedSnapshot, type Snapshot } from './source'

export interface WorkoutsState {
  model: Model | null
  fetchedAt: number | null
  /** True while a network fetch is in flight (with or without cached data on screen). */
  loading: boolean
  /** The last fetch error, if the newest attempt failed. */
  error: string | null
  reload: () => void
}

/** Cached data first, then the live sheet. */
export function useWorkouts(): WorkoutsState {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(readCachedSnapshot)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchSnapshot(controller.signal)
      .then((snap) => {
        writeCachedSnapshot(snap)
        setSnapshot(snap)
        setError(null)
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [attempt])

  const model = useMemo(() => (snapshot ? buildModel(snapshot.rows, snapshot.issues) : null), [snapshot])

  return {
    model,
    fetchedAt: snapshot?.fetchedAt ?? null,
    loading,
    error,
    reload: () => {
      setLoading(true)
      setAttempt((n) => n + 1)
    },
  }
}
