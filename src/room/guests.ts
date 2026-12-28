import { household, type Resident } from './model.ts'
import { areas, type Area } from './life.ts'
import type { Locations } from './visits.ts'

export type Guest = Exclude<Resident, 'tomori'>
export const neighbors = household.filter((who): who is Guest => who !== 'tomori')
export const stay = 10 * 60_000
export type Guests = { groups: Locations, until: Partial<Record<Guest, number>> }
export const emptyHouse: Guests = { groups: { living: [], kitchen: [], garden: [] }, until: {} }
const rooms = Object.keys(areas) as Area[]

export function guestRoom(groups: Locations, who: Guest) {
  return rooms.find(area => groups[area].includes(who))
}

export function invite(guests: Guests, who: Guest, preferred: Area, now: number) {
  const current = guestRoom(guests.groups, who)
  if (current === preferred) return { guests, area: current }
  if (current) {
    const here = guests.groups[preferred]
    // At capacity, swap the first guest in this room into the vacated spot.
    const groups = { ...guests.groups,
      [preferred]: [...here.slice(-1), who],
      [current]: guests.groups[current].filter(other => other !== who),
    }
    if (here.length === 2) groups[current].push(here[0])
    return { guests: { ...guests, groups }, area: preferred }
  }
  // Five neighbors share three rooms, with two guest positions in each.
  const area = [preferred, ...rooms].find(key => guests.groups[key].length < 2)!
  return { area, guests: {
    groups: { ...guests.groups, [area]: [...guests.groups[area], who] },
    until: { ...guests.until, [who]: now + stay },
  } }
}

export function leave(guests: Guests, now: number): Guests {
  const groups = { ...guests.groups }
  const until = { ...guests.until }
  for (const who of neighbors) {
    if ((until[who] ?? Infinity) > now) continue
    delete until[who]
    const area = guestRoom(groups, who)
    if (area) groups[area] = groups[area].filter(other => other !== who)
  }
  return { groups, until }
}
