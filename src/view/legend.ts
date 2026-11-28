import { ACTIVITIES, CATEGORIES } from '../data/catalog'
import type { ISODate } from '../data/dates'
import type { Model, Session } from '../data/model'
import { ACTIVITY_COLORS, CATEGORY_COLORS, NEUTRAL_COLOR, UNCLASSIFIED_FILL } from '../theme'
import { fill } from './colors'
import type { ColorBy } from './state'

export interface LegendItem {
  id: string
  name: string
  color: string
  count: number
}

export interface LegendGroup {
  title: string
  /** True when the items are the children of `title` (Lifting › Push · Pull · Legs). */
  nested: boolean
  items: LegendItem[]
}

export function sessionsBetween(model: Model, start: ISODate, end: ISODate): Session[] {
  return model.sessions.filter((s) => s.date >= start && s.date <= end)
}

export function buildLegend(sessions: Session[], colorBy: ColorBy, locColors: Map<string, string>): LegendGroup[] {
  const count = (pred: (s: Session) => boolean) => sessions.filter(pred).length
  const other: LegendItem[] = [
    { id: 'mixed', name: 'Mixed', color: fill([NEUTRAL_COLOR, '#2A313A']), count: count((s) => s.activity === 'mixed') },
    { id: 'unclassified', name: 'Unclassified', color: UNCLASSIFIED_FILL, count: count((s) => s.activity === 'unclassified') },
  ].filter((i) => i.count > 0 && (colorBy === 'activity' || i.id === 'unclassified'))
  const withOther = (groups: LegendGroup[]) => (other.length && colorBy !== 'location' ? [...groups, { title: 'Other', nested: false, items: other }] : groups)

  if (colorBy === 'activity') {
    return withOther(
      CATEGORIES.map((cat) => ({
        title: cat.name,
        nested: true,
        items: ACTIVITIES.filter((a) => a.category === cat.id).map((a) => ({
          id: a.id,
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
        items: CATEGORIES.map((c) => ({ id: c.id, name: c.name, color: CATEGORY_COLORS[c.id], count: count((s) => s.category === c.id) })),
      },
    ])
  }
  return [
    {
      title: 'Location',
      nested: false,
      items: [...locColors].map(([loc, color]) => ({ id: loc, name: loc, color, count: count((s) => s.location === loc) })),
    },
  ]
}
