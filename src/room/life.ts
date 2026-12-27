import { changePieces, copies, kind, nextPiece, type Piece } from './copies.ts'
import { assemble, cost, paints, type Paint, type Product } from '../games/workshop/recipes.ts'
import { dishes, type Dish, type CookingStep, growthMs, pots, seeds } from './balance.ts'
import { surprises, type Occasion } from './calendar.ts'
import type { Gift, Resident, Furniture, Room, Slot } from './model.ts'
import type { Pudding } from '../games/pudding/shop.ts'
import type { Stroke } from '../games/kindergarten/day.ts'
import type { Line } from '../games/factory/line.ts'

export const areas = { living:'リビング', kitchen:'キッチン', garden:'おにわ' }
export type Area = keyof typeof areas
export const savedAreas = { ...areas, bath:'おふろ', bedroom:'しんしつ', entrance:'げんかん', studio:'こうさくしつ' }
export function restoreArea(area: keyof typeof savedAreas): Area {
  return Object.hasOwn(areas,area) ? area as Area : 'living'
}
export type Snapshot = {
  outfits: NonNullable<Room['outfits']>, furniture: Room['furniture'], area: keyof typeof savedAreas
}
export type Creation =
  | { kind: 'flan', dish: Pudding }
  | { kind: 'sweet', line: Line }
  | { kind: 'drawing', strokes: Stroke[] }
  | { kind: 'snow', size: number }
  | ({ kind: 'outfit' | 'layout' | 'photo' } & Snapshot)
export type Work = Creation & { id: string, at: number, favorite?: boolean, eaten?: boolean }
export type Look = { dirty?: boolean, clean?: boolean, plaster?: number | null, sleeping?: boolean }
export type Mail = {
  id: string, kind: 'letter' | 'gift' | 'speech' | 'treasure' | 'party' | 'birthday'
  who: 'purin' | 'muffin', text: string, item: Gift | null, opened?: boolean
}
export type Life = {
  copies?: Partial<Record<Furniture, Piece[]>>
  paints?: Partial<Record<Piece, Paint>>
  crops?: Partial<Record<Pot, Crop>>
  inbox?: Mail[]
  rooms?: Partial<Record<Area, Room['furniture']>>
  looks?: Partial<Record<Resident, Look>>
  works?: Work[]
  display?: string
  delivered?: Partial<Record<Furniture, boolean>>
  seen?: string[]
  birthday?: string
  daily?: string
}
export type Pot = keyof typeof pots | `${keyof typeof pots}#${number}`
export type Seed = keyof typeof seeds
export type Crop = { seed: Seed, watered: number, readyAt: number }
export type Gardening =
  | { op: 'sow', pot: Pot, seed: Seed }
  | { op: 'water' | 'harvest', pot: Pot, seed: Seed, at: number }

export function isPot(item?: string): item is Pot {
  return !!item && Object.hasOwn(pots, item.split('#')[0])
}

export function gardenStep(crop: Crop | undefined, now: number): 'sow' | 'wait' | 'harvest' | 'water' {
  if (!crop) return 'sow'
  if (now < crop.readyAt) return 'wait'
  return crop.watered === 2 ? 'harvest' : 'water'
}

export type Change =
  | { op: 'cook', dish: Dish, steps: CookingStep[] }
  | { op: 'craft', product: Product, board: string, paint: Paint, price: number }
  | Gardening
  | { op: 'save', work: Work }
  | { op: 'favorite' | 'display' | 'restore', id: string }
  | { op: 'eat', id: string, who: Resident }
  | { op: 'look', who: Resident, look: Look }
  | { op: 'deliver', furniture: Furniture }
  | { op: 'open', id: string }
  | { op: 'birthday', date: string }
  | { op: 'daily', date: string, event: Occasion }
  | { op: 'seen', id: string }

export function layout(room: Room, area: Area) {
  return area === 'living' ? room.furniture : room.life?.rooms?.[area] ?? {}
}

export function arrange(room: Room, item: Piece, slot: Slot | 'bag', area: Area): Room {
  const rooms = { ...room.life?.rooms, living: room.furniture }
  for (const key of Object.keys(rooms) as Area[]) {
    const copy = { ...rooms[key] }
    for (const spot of Object.keys(copy) as Slot[]) if (copy[spot] === item) delete copy[spot]
    rooms[key] = copy
  }
  if (slot !== 'bag' && Object.hasOwn(areas,area)) rooms[area] = { ...rooms[area], [slot]: item }
  const { living, ...rest } = rooms
  return { ...room, furniture: living, life: { ...room.life, rooms: rest } }
}

export function changeLife(room: Room, change: Change): Room {
  const life: Life = { ...room.life }
  const next = { ...room, life, revision: room.revision + 1 }
  const works = life.works ?? []
  switch (change.op) {
    case 'cook': {
      const { dish, steps } = change
      if (!Object.hasOwn(dishes, dish)) return room
      const recipe = dishes[dish]
      if (!Array.isArray(steps) || steps.length !== recipe.steps.length ||
          recipe.steps.some((step, i) => step !== steps[i])) return room
      next.bag = { ...room.bag }
      for (const item of recipe.ingredients) {
        const count = next.bag[item] ?? 0
        if (count < 1) return room
        next.bag[item] = count - 1
      }
      next.bag[dish] = (room.bag[dish] ?? 0) + 1
      break
    }
    case 'craft': {
      const { product, board, paint, price } = change
      if (!product || assemble(board) !== product || !Object.hasOwn(paints, paint) ||
          price !== cost(product) || room.coins < price) return room
      next.coins -= price
      const id = nextPiece(room,product)
      life.paints = { ...life.paints, [id]: paint }
      changePieces(room,next,id,true)
      break
    }
    case 'sow':
    case 'water':
    case 'harvest': {
      const { pot, seed } = change
      if (!isPot(pot) || !Object.hasOwn(seeds, seed) || !copies(room,kind(pot)).includes(pot) ||
          !Object.values(layout(room, 'garden')).includes(pot)) return room
      const crop = life.crops?.[pot]
      life.crops = { ...life.crops }
      if (change.op === 'sow') {
        const count = room.bag[seed]
        if (crop || !count) return room
        next.bag = { ...room.bag, [seed]: count - 1 }
        life.crops[pot] = { seed, watered: 0, readyAt: 0 }
      } else {
        if (!crop || crop.seed !== seed || !Number.isSafeInteger(change.at) ||
            gardenStep(crop, change.at) !== change.op) return room
        if (change.op === 'water') {
          life.crops[pot] = { seed, watered: crop.watered + 1, readyAt: change.at + growthMs }
        } else {
          const item = seeds[seed].crop
          next.bag = { ...room.bag, [item]: (room.bag[item] ?? 0) + 1 }
          delete life.crops[pot]
        }
      }
      break
    }
    case 'save': {
      if (works.some(w => w.id === change.work.id) || JSON.stringify(change.work).length > 48000) return room
      const keep = works.slice()
      if (keep.length >= 60) {
        let index = keep.length - 1
        while (index >= 0 && (keep[index].favorite || keep[index].id === life.display)) index--
        if (index < 0) return room
        keep.splice(index, 1)
      }
      life.works = [change.work, ...keep]
      break
    }
    case 'restore': {
      const work = works.find(w => w.id === change.id)
      if (!work || !('area' in work)) return room
      if (work.kind !== 'layout') next.outfits = Object.fromEntries(
        Object.entries(work.outfits).filter(([,item]) => room.bag[item]))
      if (work.kind === 'outfit') return next
      const rooms = { ...life.rooms, living:room.furniture }
      const moving = new Set(Object.values(work.furniture))
      for (const area of Object.keys(rooms) as Area[]) {
        const current = rooms[area]!
        rooms[area] = Object.fromEntries(Object.entries(current).filter(([,item]) => !moving.has(item)))
      }
      rooms[restoreArea(work.area)] = Object.fromEntries(
        Object.entries(work.furniture).filter(([,item]) => copies(room,kind(item)).includes(item)))
      const { living, ...others } = rooms
      return { ...next, furniture:living, life:{ ...life, rooms:others } }
    }
    case 'favorite':
    case 'display':
    case 'eat': {
      const work = works.find(w => w.id === change.id)
      if (!work) return room
      if (change.op === 'favorite') {
        life.works = works.map(w => w === work ? { ...w, favorite: !w.favorite } : w)
      } else if (change.op === 'display') {
        life.display = life.display === work.id ? '' : work.id
      } else if (change.op === 'eat') {
        if (work.eaten || (work.kind !== 'sweet' && work.kind !== 'flan')) return room
        life.works = works.map(w => w === work ? { ...w, eaten: true } : w)
        const who = change.who
        const care = room.care?.[who] ?? { hunger: 40, happiness: 60 }
        next.care = { ...room.care, [who]: {
          hunger: Math.max(0, care.hunger - 50), happiness: Math.min(100, care.happiness + 20),
        } }
        if (who === 'purin' || who === 'muffin') life.looks = { ...life.looks, [who]: { ...life.looks?.[who], dirty: true, clean: false } }
      }
      break
    }
    case 'look': {
      const look = { ...life.looks?.[change.who], ...change.look }
      if (change.who !== 'purin' && change.who !== 'muffin') delete look.dirty
      life.looks = { ...life.looks, [change.who]: look }
      break
    }
    case 'deliver':
      if (!room.bag[change.furniture] || life.delivered?.[change.furniture]) return room
      life.delivered = { ...life.delivered, [change.furniture]: true }
      break
    case 'open': {
      const mail = life.inbox?.find(m => m.id === change.id)
      if (!mail || mail.opened) return room
      life.inbox = life.inbox!.map(m => m === mail ? { ...mail, opened:true } : m)
      if (mail.item) next.bag = { ...room.bag, [mail.item]: (room.bag[mail.item] ?? 0) + 1 }
      break
    }
    case 'birthday':
      life.birthday = change.date
      break
    case 'daily': {
      if (life.daily && life.daily >= change.date) return room
      const item = surprises[change.event][1]
      life.daily = change.date
      next.bag = { ...room.bag, [item]: (room.bag[item] ?? 0) + 1 }
      break
    }
    case 'seen':
      if (life.seen?.includes(change.id)) return room
      life.seen = [change.id, ...life.seen ?? []].slice(0, 60)
  }
  return next
}
