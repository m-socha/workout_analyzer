import type { ActivityId, CategoryId, EquipmentId } from './data/catalog'

/*
 * Picked for red-green colorblindness (protan/deutan) as well as normal
 * vision: every pair stays clearly apart when simulated (Machado 2009
 * models, compared in OKLab). Lifting is blues, cardio is yellows/browns,
 * each family stepping from light to dark. No purples: they read as blue.
 */

export const ACTIVITY_COLORS: Record<ActivityId, string> = {
  push: '#94ECFF',
  pull: '#24A6FF',
  legs: '#147392',
  biking: '#FFDB33',
  hiking: '#E89E6B',
  pickleball: '#916200',
}

export const CATEGORY_COLORS: Record<CategoryId, string> = {
  lifting: '#24A6FF',
  cardio: '#FFDB33',
}

/**
 * Locations get these in order of how often they're used; the first ones are
 * the most distinct. The 7th was searched with the first six fixed (closest
 * pair ~12.8 under simulated red-green vision vs ~14.2 for the six).
 */
export const LOCATION_PALETTE = ['#FFB800', '#4B68BE', '#8CB1E6', '#809B6D', '#E5D9DA', '#686867', '#7187FF']

/** Neutral (ab) movements. No gray is distinct from every color above, so neutral dots are also drawn hollow. */
export const NEUTRAL_COLOR = '#8E98A5'

/** Unclassified days are striped rather than relying on a color. */
export const UNCLASSIFIED_FILL = `repeating-linear-gradient(135deg, ${NEUTRAL_COLOR} 0 3px, transparent 3px 6px)`

/**
 * Searched for red-green colorblindness like the rest (every pair >= 11
 * apart under simulated protan/deutan, >= 18 for normal vision, all >= 3:1
 * against the background). The teal sits a hair under the dataviz chroma
 * floor (0.096 vs 0.10): raising it cost too much colorblind separation.
 */
export const EQUIPMENT_COLORS: Record<EquipmentId, string> = {
  cable: '#00AFC2',
  machine: '#D4866D',
  dumbbell: '#5770CD',
  barbell: '#A84800',
  bodyweight: '#007966',
}
