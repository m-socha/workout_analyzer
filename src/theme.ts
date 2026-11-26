import type { ActivityId, CategoryId } from './data/catalog'

/**
 * Lifting is blues, cardio is oranges. Within each family the shades step in
 * lightness too, so they stay distinguishable without relying on hue.
 */
export const ACTIVITY_COLORS: Record<ActivityId, string> = {
  push: '#B3C8FF',
  pull: '#6F93FF',
  legs: '#4058E8',
  biking: '#FFD08A',
  hiking: '#FF9845',
  pickleball: '#F0662A',
}

export const CATEGORY_COLORS: Record<CategoryId, string> = {
  lifting: '#7F9CFF',
  cardio: '#FF9A4D',
}

/** Locations get these in order of how often they're used. */
export const LOCATION_PALETTE = ['#7F9CFF', '#FF9A4D', '#4FD1A5', '#E5C454', '#F472B6', '#B39BFF', '#5EC8E5', '#E07A5F']

/** Unclassified sessions and neutral (ab) movements. */
export const NEUTRAL_COLOR = '#8E98A5'
