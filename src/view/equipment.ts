import { EQUIPMENT, type EquipmentId } from '../data/catalog'
import type { Session } from '../data/model'
import { EQUIPMENT_COLORS } from '../theme'

export interface EquipmentSlice {
  id: EquipmentId
  /** Focus key, e.g. `equipment:cable`; selecting it highlights days that used it. */
  key: string
  name: string
  color: string
  sets: number
  /** Percent of all lifting sets in range. */
  share: number
}

/** Lifting sets in range by equipment, in a fixed order so the bar doesn't reshuffle. */
export function buildEquipmentMix(inRange: Session[]): { slices: EquipmentSlice[]; total: number } {
  const totals = new Map<EquipmentId, number>()
  for (const s of inRange) {
    for (const [id, sets] of Object.entries(s.equipmentSets) as [EquipmentId, number][]) totals.set(id, (totals.get(id) ?? 0) + sets)
  }
  const total = [...totals.values()].reduce((a, b) => a + b, 0)
  const slices = EQUIPMENT.map((e) => {
    const sets = totals.get(e.id) ?? 0
    return { id: e.id, key: `equipment:${e.id}`, name: e.name, color: EQUIPMENT_COLORS[e.id], sets, share: total ? (sets / total) * 100 : 0 }
  })
  return { slices, total }
}
