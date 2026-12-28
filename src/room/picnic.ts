import { food } from './balance.ts'
import type { Room, Resident } from './model.ts'

export type Snack = keyof typeof food
export type Plates = Partial<Record<Resident,Snack>>

// Plates only point to the shared bag. Recheck counts after a sync or a guest leaving.
export function picnicTable(bag: Room['bag'], guests: Resident[], plates: Plates) {
  const remaining = { ...bag }
  const meals = guests.flatMap(target => {
    const item = plates[target]
    if (!item || !Object.hasOwn(food,item) || !remaining[item]) return []
    remaining[item] = remaining[item]! - 1
    return [{action:'give' as const,item,target}]
  })
  return { remaining, meals }
}
