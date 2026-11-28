import { ACTIVITY_BY_ID } from '../data/catalog'
import type { Model, Session } from '../data/model'
import { ACTIVITY_COLORS, CATEGORY_COLORS, LOCATION_PALETTE, NEUTRAL_COLOR, UNCLASSIFIED_FILL } from '../theme'
import type { ColorBy } from './state'

/** Busiest location first, so the main gyms keep the same colors as new places appear. */
export function locationColors(model: Model): Map<string, string> {
  const counts = new Map<string, number>()
  for (const s of model.sessions) counts.set(s.location, (counts.get(s.location) ?? 0) + 1)
  const ranked = [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b))
  return new Map(ranked.map((loc, i) => [loc, LOCATION_PALETTE[i % LOCATION_PALETTE.length]]))
}

/** One color per thing the session counts as; `mixed` sessions get one per tied activity. */
export function sessionColors(session: Session, colorBy: ColorBy, locColors: Map<string, string>): string[] {
  if (colorBy === 'location') return [locColors.get(session.location) ?? NEUTRAL_COLOR]
  if (session.activities.length === 0) return [UNCLASSIFIED_FILL]
  if (colorBy === 'category') {
    return [...new Set(session.activities.map((a) => CATEGORY_COLORS[ACTIVITY_BY_ID[a].category]))]
  }
  return session.activities.map((a) => ACTIVITY_COLORS[a])
}

/** A CSS background: a flat color, or hard diagonal bands for several. */
export function fill(colors: string[]): string {
  if (colors.length <= 1) return colors[0] ?? 'transparent'
  // A pattern can't be a gradient stop; fall back to its flat color when split.
  colors = colors.map((c) => (c === UNCLASSIFIED_FILL ? NEUTRAL_COLOR : c))
  const step = 100 / colors.length
  const stops = colors.map((c, i) => `${c} ${i * step}% ${(i + 1) * step}%`)
  return `linear-gradient(135deg, ${stops.join(', ')})`
}
