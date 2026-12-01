import { ACTIVITIES, CATEGORIES, type EquipmentId } from '../data/catalog'
import type { ISODate } from '../data/dates'
import type { Model, Session } from '../data/model'
import { ACTIVITY_COLORS, CATEGORY_COLORS, NEUTRAL_COLOR, UNCLASSIFIED_FILL } from '../theme'
import { fill } from './colors'
import type { ColorBy } from './state'

export interface LegendItem {
  /** Focus key, e.g. `activity:push`; clicking the item highlights its sessions. */
  id: string
  name: string
  color: string
  count: number
}

export interface LegendGroup {
  title: string
  /** True when the items are the children of `title` (Lifting › Push · Pull · Legs). */
  nested: boolean
  /** Set when the title itself can be selected, e.g. `category:lifting`. */
  focus?: string
  items: LegendItem[]
}

export function sessionsBetween(model: Model, start: ISODate, end: ISODate): Session[] {
  return model.sessions.filter((s) => s.date >= start && s.date <= end)
}

/** Which sessions a focus key selects, or `null` for a malformed key. */
export function matchesFocus(focus: string): ((s: Session) => boolean) | null {
  const i = focus.indexOf(':')
  const kind = focus.slice(0, i)
  const id = focus.slice(i + 1)
  if (i < 1 || !id) return null
  if (kind === 'activity') return (s) => s.activity === id
  if (kind === 'category') return (s) => s.category === id
  if (kind === 'location') return (s) => s.location === id
  if (kind === 'equipment') return (s) => (s.equipmentSets[id as EquipmentId] ?? 0) > 0
  return null
}

/** Every focus key the legend currently offers. */
export function legendFocusKeys(groups: LegendGroup[]): Set<string> {
  return new Set(groups.flatMap((g) => [...(g.focus ? [g.focus] : []), ...g.items.map((i) => i.id)]))
}

export function buildLegend(sessions: Session[], colorBy: ColorBy, locColors: Map<string, string>): LegendGroup[] {
  const count = (pred: (s: Session) => boolean) => sessions.filter(pred).length
  const other: LegendItem[] = [
    { id: 'activity:mixed', name: 'Mixed', color: fill([NEUTRAL_COLOR, '#2A313A']), count: count((s) => s.activity === 'mixed') },
    { id: 'activity:unclassified', name: 'Unclassified', color: UNCLASSIFIED_FILL, count: count((s) => s.activity === 'unclassified') },
  ].filter((i) => i.count > 0 && (colorBy === 'activity' || i.id === 'activity:unclassified'))
  const withOther = (groups: LegendGroup[]) => (other.length && colorBy !== 'location' ? [...groups, { title: 'Other', nested: false, items: other }] : groups)

  if (colorBy === 'activity') {
    return withOther(
      CATEGORIES.map((cat) => ({
        title: cat.name,
        nested: true,
        focus: `category:${cat.id}`,
        items: ACTIVITIES.filter((a) => a.category === cat.id).map((a) => ({
          id: `activity:${a.id}`,
          name: a.name,
          color: ACTIVITY_COLORS[a.id],
          count: count((s) => s.activity === a.id),
        })),
      })),
    )
  }
  if (colorBy === 'category') {
    return withOther([
      {
        title: 'Category',
        nested: false,
        items: CATEGORIES.map((c) => ({ id: `category:${c.id}`, name: c.name, color: CATEGORY_COLORS[c.id], count: count((s) => s.category === c.id) })),
      },
    ])
  }
  // Places come and go, so only list the ones used in this range.
  return [
    {
      title: 'Location',
      nested: false,
      items: [...locColors].map(([loc, color]) => ({ id: `location:${loc}`, name: loc, color, count: count((s) => s.location === loc) })).filter((i) => i.count > 0),
    },
  ]
}
