import { furniture } from './balance.ts'
import type { Furniture, Item, Room } from './model.ts'

export type Piece = Furniture | `${Furniture}#${number}`
export type Owned = Item | Piece

export function kind(id: Piece): Furniture
export function kind(id: Owned): Item
export function kind(id: Owned): Item {
  return id.split('#')[0] as Item
}

// Old saves and single pieces use the catalog key. Keep existing ids stable when one is sold.
export function copies(room: Room, item: Furniture): Piece[] {
  return room.life?.copies?.[item] ?? (room.bag[item] ? [item] : [])
}

export function nextPiece(room: Room, item: Furniture): Piece {
  const used = new Set(copies(room,item))
  if (!used.has(item)) return item
  let n = 2
  while (used.has(`${item}#${n}`)) n++
  return `${item}#${n}`
}

export function inventory(room: Room, item: Item): Owned[] {
  return item in furniture ? copies(room,item as Furniture) : room.bag[item] ? [item] : []
}

export function changePieces(room: Room, next: Room, id: Piece, add: boolean) {
  const item = kind(id)
  const before = copies(room,item)
  const after = add ? [...before,id] : before.filter(key => key !== id)
  next.bag = { ...room.bag, [item]: after.length }
  if (!before.length || (!room.life?.copies && !after.length)) return
  const records = { ...room.life?.copies }
  if (!after.length || after.length === 1 && after[0] === item) delete records[item]
  else records[item] = after
  next.life = { ...next.life, copies:records }
}
