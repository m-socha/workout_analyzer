/**
 * Hand-maintained lookup tables. This is the only place classification is
 * decided: the sheet only records movement names, and everything else
 * (a session's activity, its category, its location bucket) is derived from
 * these tables. A movement missing from MOVEMENTS shows up as unclassified.
 */

export type CategoryId = 'lifting' | 'cardio'
export type ActivityId = 'push' | 'pull' | 'legs' | 'biking' | 'hiking' | 'pickleball'

/** `neutral` movements (abs) never decide a session's activity. */
export type MovementClass = ActivityId | 'neutral'

export interface Category {
  id: CategoryId
  name: string
}

export interface Activity {
  id: ActivityId
  name: string
  category: CategoryId
}

export const CATEGORIES: readonly Category[] = [
  { id: 'lifting', name: 'Lifting' },
  { id: 'cardio', name: 'Cardio' },
]

export const ACTIVITIES: readonly Activity[] = [
  { id: 'push', name: 'Push', category: 'lifting' },
  { id: 'pull', name: 'Pull', category: 'lifting' },
  { id: 'legs', name: 'Legs', category: 'lifting' },
  { id: 'biking', name: 'Biking', category: 'cardio' },
  { id: 'hiking', name: 'Hiking', category: 'cardio' },
  { id: 'pickleball', name: 'Pickleball', category: 'cardio' },
]

export const ACTIVITY_BY_ID: Record<ActivityId, Activity> = Object.fromEntries(
  ACTIVITIES.map((a) => [a.id, a]),
) as Record<ActivityId, Activity>

/** Sheet spellings that should be read as a different movement name. */
export const ALIASES: Record<string, string> = {
  Cardio: 'Biking',
}

/** Sessions of these activities are bucketed into one location. */
export const LOCATION_BUCKETS: Partial<Record<ActivityId, string>> = {
  hiking: 'Trails',
}

export const MOVEMENTS: Record<string, MovementClass> = {
  // Push: chest, shoulders (front/side delts), triceps
  'Arm pad machine lateral raise': 'push',
  'Barbell skull crusher': 'push',
  'Bench press': 'push',
  'Bent-over cable fly': 'push',
  'Dumbbell lateral raises': 'push',
  'Hammer Strength machine chest press': 'push',
  'Hammer Strength machine shoulder press': 'push',
  'Inclined dumbbell bench press': 'push',
  'Inclined machine chest press': 'push',
  'Inclined smith machine chest press': 'push',
  'Overhead tricep cable extension': 'push',
  'Overhead tricep extension machine': 'push',
  'Pec deck': 'push',
  'Single-arm cable tricep pushdown': 'push',
  'Single-arm cable tricep underhand pulldown': 'push',
  'Single-arm lateral cable raise': 'push',
  'Standing cable fly': 'push',
  'Standing machine lateral raise': 'push',
  'Supported dips': 'push',
  'Tricep pulldown': 'push',
  'Tricep pushdown': 'push',
  'Tricep underhand pulldown': 'push',
  'Vertical butterfly': 'push',

  // Pull: back, lats, rear delts, traps, biceps
  'Bar cable curl': 'pull',
  'Barbell curl': 'pull',
  'Barbell preacher curl': 'pull',
  'Barbell shrug': 'pull',
  'Bayesian cable curl': 'pull',
  'Bent over seated cable row': 'pull',
  'Bent-over single-arm cable rows': 'pull',
  'Bent-over smith machine row': 'pull',
  'Cable lat pushdown': 'pull',
  'Cable shrug': 'pull',
  'Chest-supported dumbbell bench row': 'pull',
  'Chest-supported dumbbell rear delt row': 'pull',
  'Chest-supported machine row': 'pull',
  'Chest-supported seated cable row': 'pull',
  'Chest-supported T-bar row': 'pull',
  'Dumbbell hammer curl': 'pull',
  'Dumbbell hammer preacher curl': 'pull',
  'Dumbbell shrug': 'pull',
  'Face pull': 'pull',
  'Hammer Bayesian cable curl': 'pull',
  'Hammer preacher curl machine': 'pull',
  'Kneeling single-arm cable lat pulldown': 'pull',
  'Lat pulldown': 'pull',
  'Lat pulldown machine': 'pull',
  'Plate-loaded chest-supported row machine': 'pull',
  'Preacher curl machine': 'pull',
  'Rope hammer curl': 'pull',
  'Seated chest-supported row machine': 'pull',
  'Single-arm cable lat pushdown': 'pull',
  'Single-arm lat machine pushdown': 'pull',
  'Single-arm reverse pec deck': 'pull',
  'Smith machine shrug': 'pull',
  'Supported pull-up': 'pull',

  // Legs
  'Barbell squat': 'legs',
  'Hack squat': 'legs',
  'Hip abductor': 'legs',
  'Hip adductor': 'legs',
  'Leg press': 'legs',
  'Lying hamstring curl': 'legs',
  'Quad extension': 'legs',
  'Seated calf raise': 'legs',
  'Seated hamstring curl': 'legs',
  'Standing calf raise': 'legs',

  // Abs: done on any day, so they never decide the session
  'Cable crunch': 'neutral',
  'Hanging leg raise': 'neutral',
  'Machine ab crunch': 'neutral',
  'Suspended leg raise': 'neutral',

  // Cardio
  Biking: 'biking',
  Hiking: 'hiking',
  Pickleball: 'pickleball',
}
