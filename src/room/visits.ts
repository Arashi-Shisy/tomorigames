import { residents, friends, places, type Resident, type Room, type Slot, type Furniture } from './model.ts'

export type Visit = { slot: Slot, item: Furniture, phase: 'walk' | 'use' | 'return' }
export type Visits = Partial<Record<Resident, Visit>>

export function occupied(visits: Visits, slot: Slot) {
  return friends.some(who => visits[who]?.slot === slot && visits[who]?.phase !== 'return')
}

export function startVisit(visits: Visits, who: Resident, slot: Slot, furniture: Room['furniture'], reduced: boolean): Visits {
  const item = furniture[slot]
  if (!item || occupied(visits, slot)) return visits
  return { ...visits, [who]: { slot, item, phase: reduced ? 'use' : 'walk' } }
}

export function startIdleVisit(visits: Visits, furniture: Room['furniture'], looks?: NonNullable<Room['life']>['looks']): Visits {
  const idle = friends.filter(who => !visits[who] && !looks?.[who]?.sleeping)
  const free = places.filter(slot => furniture[slot] && !occupied(visits, slot))
  if (!idle.length || !free.length) return visits
  const who = idle[Math.floor(Math.random() * idle.length)]
  const slot = free.find(s => furniture[s] === residents[who].seat) ?? free[Math.floor(Math.random() * free.length)]
  return startVisit(visits, who, slot, furniture, false)
}

export function advanceVisit(visits: Visits, who: Resident, visit: Visit, reduced: boolean, removed: boolean): Visits {
  // Ignore a timer from before the player picked another piece of furniture.
  if (visits[who] !== visit) return visits
  const next = { ...visits }
  if (removed || visit.phase === 'return' || (reduced && visit.phase === 'use')) delete next[who]
  else next[who] = { ...visit, phase: visit.phase === 'walk' ? 'use' : 'return' }
  return next
}
