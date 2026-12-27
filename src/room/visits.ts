import { kind, type Piece } from './copies.ts'
import { isPot, layout, type Area } from './life.ts'
import { residents, household, friends, places, type Resident, type Room, type Slot, type Furniture } from './model.ts'

export type Visit = { slot: Slot, piece: Piece, item: Furniture, phase: 'walk' | 'use' | 'return' }
export type Visits = Partial<Record<Resident, Visit>>

export function occupied(visits: Visits, slot: Slot) {
  return household.some(who => visits[who]?.slot === slot && visits[who]?.phase !== 'return')
}

export function startVisit(visits: Visits, who: Resident, slot: Slot, furniture: Room['furniture'], reduced: boolean): Visits {
  const item = furniture[slot]
  if (!item || occupied(visits, slot)) return visits
  return { ...visits, [who]: { slot, piece:item, item:kind(item), phase: reduced ? 'use' : 'walk' } }
}

export function startIdleVisit(visits: Visits, furniture: Room['furniture'], looks?: NonNullable<Room['life']>['looks'],
  guests: Resident[] = friends, reduced = false): Visits {
  const idle = guests.filter(who => !visits[who] && !looks?.[who]?.sleeping)
  const free = places.filter(slot => furniture[slot] && !occupied(visits, slot))
  if (!idle.length || !free.length) return visits
  const who = idle[Math.floor(Math.random() * idle.length)]
  const slot = free.find(s => kind(furniture[s]!) === residents[who].seat) ?? free[Math.floor(Math.random() * free.length)]
  return startVisit(visits, who, slot, furniture, reduced)
}

export function advanceVisit(visits: Visits, who: Resident, visit: Visit, reduced: boolean, removed: boolean): Visits {
  // Ignore a timer from before the player picked another piece of furniture.
  if (visits[who] !== visit) return visits
  const next = { ...visits }
  if (removed || visit.phase === 'return' || (reduced && visit.phase === 'use')) delete next[who]
  else next[who] = { ...visit, phase: visit.phase === 'walk' ? 'use' : 'return' }
  return next
}

export type Locations = Record<Area, Resident[]>

export function distribute(): Locations {
  const guests = household.filter(who => who !== 'tomori')
  const result: Locations = { living: [], kitchen: [], garden: [] }
  const rooms = Object.keys(result) as Area[]
  const offset = Math.floor(Math.random() * rooms.length)
  let i = offset
  while (guests.length) {
    const [who] = guests.splice(Math.floor(Math.random() * guests.length), 1)
    result[rooms[i++ % rooms.length]].push(who)
  }
  return result
}

// Only swap idle residents. Neither a three-minute visit nor a nap is interrupted.
export function relocate(groups: Locations, visits: Visits, room: Room): Locations {
  const candidates = (Object.keys(groups) as Area[]).flatMap(area =>
    groups[area].filter(who => !visits[who] && !room.life?.looks?.[who]?.sleeping).map(who => ({ area, who })))
  const pairs = candidates.flatMap((a,i) => candidates.slice(i+1).filter(b => a.area !== b.area).map(b => [a,b]))
  if (!pairs.length) return groups
  const [a,b] = pairs[Math.floor(Math.random() * pairs.length)]
  return { ...groups,
    [a.area]: groups[a.area].map(who => who === a.who ? b.who : who),
    [b.area]: groups[b.area].map(who => who === b.who ? a.who : who),
  }
}

export function settle(visits: Visits, home: Room, groups: Locations, entering: boolean, reduced: boolean) {
  const next = { ...visits }
  for (const area of Object.keys(groups) as Area[]) {
    const furniture = { ...layout(home, area) }
    if (area === 'garden') {
      for (const slot of places) if (isPot(furniture[slot])) delete furniture[slot]
    }
    const guests = groups[area]
    let local: Visits = {}
    for (const who of guests) if (next[who]) local[who] = next[who]
    for (const who of guests) {
      if (!local[who] && (!entering || Math.random() < .85)) {
        local = startIdleVisit(local, furniture, home.life?.looks, [who], entering || reduced)
      }
    }
    Object.assign(next, local)
  }
  return next
}
