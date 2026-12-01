import {
  ACTIVITY_BY_ID,
  ALIASES,
  LOCATION_BUCKETS,
  MOVEMENT_EQUIPMENT,
  MOVEMENTS,
  type ActivityId,
  type CategoryId,
  type EquipmentId,
  type MovementClass,
} from './catalog'
import type { ISODate } from './dates'
import type { SheetRow } from './parse'

export type IssueKind = 'no-header' | 'bad-date' | 'missing-movement' | 'missing-date' | 'unknown-movement'

export interface Issue {
  kind: IssueKind
  tab: string
  row?: number
  message: string
}

/** `mixed`: a tie between activities. `unclassified`: no movement we can classify. */
export type SessionActivity = ActivityId | 'mixed' | 'unclassified'

export interface Movement {
  /** URL-safe slug of the name, e.g. `lat-pulldown`. */
  id: string
  name: string
  /** `null` when the movement isn't in the catalog. */
  class: MovementClass | null
  /** `null` for cardio and for movements without an equipment entry. */
  equipment: EquipmentId | null
}

export interface Entry {
  movementId: string
  sets?: number
  notes?: string
  /** Position within the session, from 0. */
  order: number
  source: { tab: string; row: number }
}

export interface Session {
  /** `<date>#<n>`, n counting sessions on that day from 1. */
  id: string
  date: ISODate
  gymRaw: string
  location: string
  activity: SessionActivity
  /** For `mixed` sessions, the tied activities. Otherwise just the one. */
  activities: ActivityId[]
  category: CategoryId | null
  /** Sets done with each kind of equipment (lifting only). */
  equipmentSets: Partial<Record<EquipmentId, number>>
  entries: Entry[]
}

export interface Model {
  sessions: Session[]
  movements: Map<string, Movement>
  /** Sessions grouped by date, in the order they were logged. */
  byDate: Map<ISODate, Session[]>
  issues: Issue[]
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

const CATALOG_BY_KEY = new Map(Object.entries(MOVEMENTS).map(([name, cls]) => [name.toLowerCase(), { name, cls }]))
const ALIAS_BY_KEY = new Map(Object.entries(ALIASES).map(([from, to]) => [from.toLowerCase(), to]))

/** Resolves a typed name to its catalog entry, ignoring case and applying aliases. */
export function lookupMovement(typed: string): Omit<Movement, 'id'> {
  const key = typed.toLowerCase()
  const aliased = ALIAS_BY_KEY.get(key)
  const hit = CATALOG_BY_KEY.get((aliased ?? typed).toLowerCase())
  if (hit) return { name: hit.name, class: hit.cls, equipment: MOVEMENT_EQUIPMENT[hit.name] ?? null }
  return { name: aliased ?? typed, class: null, equipment: null }
}

function classify(classes: (MovementClass | null)[]): { activity: SessionActivity; activities: ActivityId[] } {
  const counts = new Map<ActivityId, number>()
  for (const c of classes) {
    if (c && c !== 'neutral') counts.set(c, (counts.get(c) ?? 0) + 1)
  }
  if (counts.size === 0) return { activity: 'unclassified', activities: [] }
  const top = Math.max(...counts.values())
  const leaders = [...counts.keys()].filter((a) => counts.get(a) === top)
  return leaders.length === 1 ? { activity: leaders[0], activities: leaders } : { activity: 'mixed', activities: leaders }
}

function categoryOf(activities: ActivityId[]): CategoryId | null {
  const cats = new Set(activities.map((a) => ACTIVITY_BY_ID[a].category))
  return cats.size === 1 ? [...cats][0] : null
}

export function buildModel(rows: SheetRow[], parseIssues: Issue[] = []): Model {
  const issues = [...parseIssues]
  const movements = new Map<string, Movement>()
  const groups: { first: SheetRow; rows: SheetRow[] }[] = []

  let current: { first: SheetRow; rows: SheetRow[] } | null = null
  let currentTab = ''
  for (const row of rows) {
    if (row.tab !== currentTab) {
      current = null
      currentTab = row.tab
    }
    if (row.date) {
      current = { first: row, rows: [row] }
      groups.push(current)
    } else if (current) {
      current.rows.push(row)
    } else {
      issues.push({ kind: 'missing-date', tab: row.tab, row: row.row, message: `"${row.movement}" isn't under any dated session` })
    }
  }

  const reportedUnknown = new Set<string>()
  const sessions: Session[] = groups.map(({ first, rows: sessionRows }) => {
    const entries: Entry[] = []
    const classes: (MovementClass | null)[] = []
    const equipmentSets: Partial<Record<EquipmentId, number>> = {}
    sessionRows.forEach((r, order) => {
      const resolved = lookupMovement(r.movement)
      const id = slugify(resolved.name)
      if (!movements.has(id)) movements.set(id, { id, ...resolved })
      if (resolved.class === null && !reportedUnknown.has(id)) {
        reportedUnknown.add(id)
        issues.push({ kind: 'unknown-movement', tab: r.tab, row: r.row, message: `"${r.movement}" isn't in the movement catalog` })
      }
      classes.push(resolved.class)
      if (resolved.equipment) equipmentSets[resolved.equipment] = (equipmentSets[resolved.equipment] ?? 0) + (r.sets ?? 0)
      entries.push({ movementId: id, sets: r.sets, notes: r.notes, order, source: { tab: r.tab, row: r.row } })
    })
    const { activity, activities } = classify(classes)
    const gymRaw = first.gym ?? ''
    const bucket = activity === 'mixed' || activity === 'unclassified' ? undefined : LOCATION_BUCKETS[activity]
    return {
      id: '',
      date: first.date!,
      gymRaw,
      location: bucket ?? (gymRaw || 'Unknown'),
      activity,
      activities,
      category: categoryOf(activities),
      equipmentSets,
      entries,
    }
  })

  // Tabs are months, but sort anyway so out-of-order tabs or rows still work.
  sessions.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  const byDate = new Map<ISODate, Session[]>()
  for (const s of sessions) {
    const sameDay = byDate.get(s.date) ?? []
    sameDay.push(s)
    s.id = `${s.date}#${sameDay.length}`
    byDate.set(s.date, sameDay)
  }

  return { sessions, movements, byDate, issues }
}
