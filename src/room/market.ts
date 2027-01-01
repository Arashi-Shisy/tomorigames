import { parts, product } from '../games/factory/line.ts'
import { inventory, type Owned } from './copies.ts'
import { items } from './balance.ts'
import type { Creation } from './life.ts'
import type { Item, Room } from './model.ts'

export type Batch = Extract<Creation, { kind: 'flan' | 'sweet' }>
export type Shelf = 'left' | 'middle' | 'right' | 'extraLeft' | 'extraRight'

export function bakedItem(batch: Batch, premium=false) {
  if (batch.kind === 'flan') {
    const { color, shape, extra = 0 } = batch.dish
    return [color, shape, extra].every((n,i) => Number.isInteger(n) && n >= 0 && n <= (i === 2 ? 4 : 3)) ? 'flan' : undefined
  }
  const dish = product(batch.line)
  if (!dish.length || batch.line.length > 6 || dish.some(part => !parts.includes(part))) return
  if (premium && dish.join(',') === 'sponge,cream,sponge,cream,star') return 'partyCake'
  for (const part of dish) {
    switch (part) {
      case 'sponge': return 'cake'
      case 'waffle': case 'pancake': case 'macaron': case 'donut': case 'cookie': return part
      case 'mint': case 'ice': return 'ice'
    }
  }
  return 'cake'
}

export function shippingList(room: Room) {
  const used = new Set<string>([
    ...Object.keys(room.life?.crops ?? {}),
    ...Object.values(room.outfits ?? {}),
    ...Object.values(room.furniture),
    ...Object.values(room.life?.rooms ?? {}).flatMap(layout => Object.values(layout)),
  ])
  return (Object.keys(items) as Item[]).flatMap(item => inventory(room,item)).filter(id => !used.has(id))
}

export function stockWork(room: Room, item: Owned, id?: string) {
  return room.life?.works?.find(work => work.stock === item && !work.eaten && (!id || work.id === id))
}

// A shelf points at stock in the bag. Never duplicate a piece, or reserve it
// indefinitely when a child wants to give it away, wear it or move it home.
export function reconcileStock(before: Room, next: Room, sold?: Owned, workId?: string): Room {
  if (before === next || !next.life) return next
  if (before.bag !== next.bag && next.life.works) {
    const works = next.life.works
    const used = works.find(w => w.stock && !w.eaten && (!workId || w.id === workId)
      && (next.bag[w.stock] ?? 0) < (before.bag[w.stock] ?? 0))
    if (used) {
      const servings = used.servings ?? 1
      const changed = servings > 1
        ? { ...used, servings:servings - 1 }
        : { ...used, eaten:true }
      next.life = { ...next.life, works:works.map(w => w === used ? changed : w) }
    }
  }
  if (next.life.stall) {
    const available = shippingList(next)
    const stall = Object.fromEntries(Object.entries(next.life.stall).filter(([,item]) => item !== sold && available.includes(item)))
    next.life = { ...next.life, stall }
  }
  return next
}
