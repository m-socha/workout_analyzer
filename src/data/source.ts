import type { Issue } from './model'
import type { ParseResult } from './parse'

const SHEET_ID = '1TTuCGhNwXn546A1THxUV-_BFRkO4fZAX5UswdoWk4JY'

/** Link-shared sheet export. Returns the live workbook, with CORS allowed. */
export const SHEET_EXPORT_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=xlsx`
export const SHEET_EDIT_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`

const CACHE_KEY = 'workout-analyzer:sheet:v1'

export interface Snapshot extends ParseResult {
  fetchedAt: number
}

export async function fetchSnapshot(signal?: AbortSignal): Promise<Snapshot> {
  // SheetJS is most of the bundle; load it alongside the download so cached data can draw first.
  const [res, { parseWorkbook }] = await Promise.all([fetch(SHEET_EXPORT_URL, { signal, cache: 'no-store' }), import('./parse')])
  if (!res.ok) throw new Error(`Google Sheets returned ${res.status}`)
  const { rows, issues } = parseWorkbook(new Uint8Array(await res.arrayBuffer()))
  return { rows, issues, fetchedAt: Date.now() }
}

/** The last snapshot this browser fetched, so the page can draw before the network answers. */
export function readCachedSnapshot(): Snapshot | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const snap = JSON.parse(raw) as Snapshot
    return Array.isArray(snap.rows) && typeof snap.fetchedAt === 'number' ? { ...snap, issues: snap.issues ?? ([] as Issue[]) } : null
  } catch {
    return null
  }
}

export function writeCachedSnapshot(snap: Snapshot): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(snap))
  } catch {
    // Storage full or blocked: the cache is only a speed-up.
  }
}
