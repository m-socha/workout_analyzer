/**
 * Hand-maintained lookup tables. This is the only place classification is
 * decided: the sheet only records movement names, and everything else
 * (a session's activity, its category, its location bucket, a movement's
 * equipment) is derived from these tables. A movement missing from MOVEMENTS
 * shows up as unclassified.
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
  'Rear delt machine row': 'pull',
  'Rope hammer curl': 'pull',
  'Seated chest-supported row machine': 'pull',
  'Shrug machine': 'pull',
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

export type EquipmentId = 'barbell' | 'dumbbell' | 'cable' | 'machine' | 'bodyweight'

export const EQUIPMENT: readonly { id: EquipmentId; name: string }[] = [
  { id: 'cable', name: 'Cable' },
  { id: 'machine', name: 'Machine' },
  { id: 'dumbbell', name: 'Dumbbell' },
  { id: 'barbell', name: 'Barbell' },
  { id: 'bodyweight', name: 'Bodyweight' },
]

/*
 * What each lifting movement is done with. The rule: cable = a handle on a
 * pulley you steer freely; machine = a station whose pad, lever or track
 * guides the path (Smith machine and assisted dips/pull-ups included);
 * free weights = you balance everything. Extra load doesn't change the
 * category (a leg raise with a dumbbell is still bodyweight).
 * Cardio has no equipment.
 */
export const MOVEMENT_EQUIPMENT: Record<string, EquipmentId> = {
  'Barbell curl': 'barbell',
  'Barbell preacher curl': 'barbell',
  'Barbell shrug': 'barbell',
  'Barbell skull crusher': 'barbell',
  'Barbell squat': 'barbell',
  'Bench press': 'barbell',

  'Chest-supported dumbbell bench row': 'dumbbell',
  'Chest-supported dumbbell rear delt row': 'dumbbell',
  'Dumbbell hammer curl': 'dumbbell',
  'Dumbbell hammer preacher curl': 'dumbbell',
  'Dumbbell lateral raises': 'dumbbell',
  'Dumbbell shrug': 'dumbbell',
  'Inclined dumbbell bench press': 'dumbbell',

  'Bar cable curl': 'cable',
  'Bayesian cable curl': 'cable',
  'Bent over seated cable row': 'cable',
  'Bent-over cable fly': 'cable',
  'Bent-over single-arm cable rows': 'cable',
  'Cable crunch': 'cable',
  'Cable lat pushdown': 'cable',
  'Cable shrug': 'cable',
  'Chest-supported seated cable row': 'cable',
  'Face pull': 'cable',
  'Hammer Bayesian cable curl': 'cable',
  'Kneeling single-arm cable lat pulldown': 'cable',
  'Lat pulldown': 'cable',
  'Overhead tricep cable extension': 'cable',
  'Rope hammer curl': 'cable',
  'Single-arm cable lat pushdown': 'cable',
  'Single-arm cable tricep pushdown': 'cable',
  'Single-arm cable tricep underhand pulldown': 'cable',
  'Single-arm lateral cable raise': 'cable',
  'Standing cable fly': 'cable',
  'Tricep pulldown': 'cable',
  'Tricep pushdown': 'cable',
  'Tricep underhand pulldown': 'cable',

  'Arm pad machine lateral raise': 'machine',
  'Bent-over smith machine row': 'machine',
  'Chest-supported machine row': 'machine',
  'Chest-supported T-bar row': 'machine',
  'Hack squat': 'machine',
  'Hammer preacher curl machine': 'machine',
  'Hammer Strength machine chest press': 'machine',
  'Hammer Strength machine shoulder press': 'machine',
  'Hip abductor': 'machine',
  'Hip adductor': 'machine',
  'Inclined machine chest press': 'machine',
  'Inclined smith machine chest press': 'machine',
  'Lat pulldown machine': 'machine',
  'Leg press': 'machine',
  'Lying hamstring curl': 'machine',
  'Machine ab crunch': 'machine',
  'Overhead tricep extension machine': 'machine',
  'Pec deck': 'machine',
  'Plate-loaded chest-supported row machine': 'machine',
  'Preacher curl machine': 'machine',
  'Quad extension': 'machine',
  'Rear delt machine row': 'machine',
  'Seated calf raise': 'machine',
  'Seated chest-supported row machine': 'machine',
  'Seated hamstring curl': 'machine',
  'Shrug machine': 'machine',
  'Single-arm lat machine pushdown': 'machine',
  'Single-arm reverse pec deck': 'machine',
  'Smith machine shrug': 'machine',
  'Standing calf raise': 'machine',
  'Standing machine lateral raise': 'machine',
  'Supported dips': 'machine',
  'Supported pull-up': 'machine',
  'Vertical butterfly': 'machine',

  'Hanging leg raise': 'bodyweight',
  'Suspended leg raise': 'bodyweight',
}
