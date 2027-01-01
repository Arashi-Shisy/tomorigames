import { recordSale, saleAllowed } from './economy.ts'
import type { Guest } from './guests.ts'
import { reconcileStock, shippingList, stockWork } from './market.ts'
export { shippingList }
import { inventory, kind, changePieces, nextPiece, type Owned, type Piece } from './copies.ts'
import { arrange, changeLife, type Life, type Area, type Change } from './life.ts'
import { giftChance, playCare, clothes, food, furniture, gifts, items, rewards } from './balance.ts'
export { clothes, furniture, gifts, items, rewards }

export const residents = {
  elephant: { name:'ゾウ', thanks:'うれしいぞう！', food:'banana', seat:'bench', game:'blocks', ask:'ぶろっくで あそぼ！', yum:'あまくて おいしい！', joy:'つみき だいすき！' },
  zebra: { name:'シマウマ', thanks:'やったー！', food:'carrot', seat:'horse', game:'ride', ask:'くるまに のろう！', yum:'ぽりぽり おいしい！', joy:'とどいたね！' },
  koala: { name:'コアラ', thanks:'ありがとう！', food:'apple', seat:'cushion', game:'hide', ask:'かくれんぼ しよう！', yum:'しゃきしゃき！', joy:'みつけたね！' },
  purin: { name: 'プリン', thanks: 'うれしいな〜', food:'flan', seat:'sofa', game:'dance', ask:'のんびり おどろう？', yum:'とろ〜り しあわせ！', joy:'ダンス だいすき〜' },
  tomori: { name: 'ともり', thanks: 'やったあ！', food:'berry', seat:'easel', game:'snow', ask:'ゆきで あそぼ！', yum:'あまくて だいすき！', joy:'ゆきって たのしい！' },
  muffin: { name: 'マフィン', thanks: 'ありがとう！', food:'donut', seat:'slide', game:'hide', ask:'かくれんぼ しよう！', yum:'さくさく さいこう！', joy:'かくれるの とくい！' },
} as const
export const slots = {
  left: 'ひだり おく', backA: 'おくの ひだり', backB: 'おくの まんなか', backC: 'おくの みぎ', right: 'みぎ おく',
  sideA: 'ひだり', sideB: 'みぎ',
  frontLeft: 'ひだり まえ', frontA: 'まえの ひだり', frontB: 'まえの まんなか', frontC: 'まえの みぎ', frontRight: 'みぎ まえ',
}
export type Clothing = keyof typeof clothes
export type Outfit = Clothing | 'usual'
export type Resident = keyof typeof residents
export type Slot = keyof typeof slots
export type Gift = keyof typeof gifts
export type Furniture = keyof typeof furniture
export type Item = keyof typeof items

export type Reward = keyof typeof rewards

export type Partner = 'purin' | 'muffin' | 'solo' | 'both'
export type Move =
  | { action: 'earn', item: Gift, target?: Reward, partner?: Partner, bonus?: boolean }
  | { action: 'ship', item: Owned, target: string, workId?: string, buyer?:Guest, mode?:'order'|'shop' }
  | { action: 'buy', item: Item, target?: string }
  | { action: 'give', item: Gift, target: Resident }
  | { action: 'dress', item: Outfit, target: Resident }
  | { action: 'place', item: Piece, target: Slot | 'bag', area?: Area }
  | { action: 'life', item: Change['op'], change: Change }

export const household = Object.keys(residents) as Resident[]
// Only the original trio participate in mini-games and have costumes.
export const friends: Resident[] = ['purin', 'tomori', 'muffin']
export const places = Object.keys(slots) as Slot[]
export function isFood(item: Gift) {
  return item in food
}

type Care = { hunger: number, happiness: number }
export type Room = {
  // Old offline snapshots have neither field until their next sync.
  care_at?: string
  care?: Partial<Record<Resident, Care>>
  outfits?: Partial<Record<Resident, Clothing>>
  life?: Life
  revision: number
  coins: number
  bag: Partial<Record<Item, number>>
  gifts: Partial<Record<Resident, { last: Gift, count: number }>>
  furniture: Partial<Record<Slot, Piece>>
}

export const initial: Room = {
  revision: 0, coins: 10,
  bag: {}, furniture: {}, gifts: {}, care: {}, outfits: {},
}

export function condition(room: Room, who: Resident): Care {
  return room.care?.[who] ?? { hunger: 40, happiness: 60 }
}

// Match the server's whole-hour clock when displaying a cached save.
export function advanceCare(room: Room, now: number): Room {
  if (!room.care_at) return room
  const start = Date.parse(room.care_at)
  const hour = 3_600_000
  const elapsed = Math.floor((now - start) / hour)
  if (!(elapsed > 0)) return room
  const care: Room['care'] = {}
  for (const who of household) {
    const { hunger, happiness } = condition(room, who)
    care[who] = {
      hunger: Math.min(100, hunger + 2 * elapsed),
      happiness: Math.max(Math.min(30, happiness), happiness - elapsed),
    }
  }
  return { ...room, care, care_at: new Date(start + elapsed * hour).toISOString() }
}

export function gameReward(game: Exclude<Reward, 'delivery'>, partner: Partner | undefined, roll: number) {
  return { action:'earn', item:rewards[game].item, target:game, partner, bonus:roll < giftChance } as const
}

// Apply the same rules as tomori_play while the tablet is offline.
export function apply(room: Room, move: Move): Room {
  const next = applyMove(room,move)
  if (move.action === 'ship') return reconcileStock(room,next===room || !move.buyer || !move.mode ? next : recordSale(next,move.buyer,kind(move.item),move.mode),move.item,move.workId)
  const eaten = move.action === 'life' && move.change.op === 'eat' ? move.change.id : undefined
  return reconcileStock(room,next,undefined,eaten)
}

function applyMove(room: Room, move: Move): Room {
  if (move.action === 'life') return changeLife(room, move.change)
  const { item, action } = move
  const next = { ...room, revision: room.revision + 1 }
  if (action === 'dress') {
    if (!friends.includes(move.target)) return room
    next.outfits = { ...room.outfits }
    if (item === 'usual') delete next.outfits[move.target]
    else if (room.bag[item]) next.outfits[move.target] = item
    else return room
    return next
  }
  const base = kind(item)
  const count = room.bag[base] ?? 0
  if (move.action === 'place' && !inventory(room,base).includes(item)) return room
  if (action === 'buy' || action === 'earn' || action === 'ship') {
    const price = items[base].price
    if (action === 'buy') {
      if (room.coins < price || (item in clothes && count)) return room
      if (move.target !== undefined && move.target !== String(price)) return room
      next.coins -= price
      if (item in furniture) {
        changePieces(room,next,nextPiece(room,item as Furniture),true)
        return next
      }
    } else {
      if (action === 'ship') {
        if (!shippingList(room).includes(item) || move.target !== String(price)) return room
        if(room.life?.economy ? !move.buyer || !move.mode || !saleAllowed(room,item,move.buyer,move.mode) : !!move.buyer || !!move.mode) return room
        if (move.workId && !stockWork(room,item,move.workId)) return room
        next.coins += price
        if (room.life?.paints && base in furniture) {
          const paints = { ...room.life.paints }
          delete paints[item as Piece]
          next.life = { ...room.life, paints }
        }
      } else {
        // Legacy offline rewards didn't specify the game and paid one coin.
        const prize = move.target === undefined ? { item, coins: 1 } : rewards[move.target]
        if (prize?.item !== item) return room
        next.coins += prize.coins
        if(room.life?.economy) next.life={...room.life,economy:{...room.life.economy,play:room.life.economy.play+1}}
      }
      const game = move.action === 'ship' ? 'delivery' : move.target
      const [hungry, happy] = game ? playCare[game] : [0, 2]
      const partner = move.action === 'ship' ? 'both' : move.partner ?? (game === 'meal' ? 'purin' : 'both')
      next.care = { ...room.care }
      for (const who of friends) {
        if (who !== 'tomori' && partner !== 'both' && who !== partner) continue
        const { hunger, happiness } = condition(room, who)
        next.care[who] = {
          hunger: Math.min(100, Math.max(0, hunger + hungry)),
          happiness: Math.min(100, happiness + happy),
        }
      }
    }
    if (move.action === 'ship' && base in furniture) {
      changePieces(room,next,item as Piece,false)
    } else if (move.action !== 'earn' || move.bonus !== false) {
      next.bag = { ...room.bag, [item]: count + (action === 'ship' ? -1 : 1) }
    }
  } else if (!count) {
    return room
  } else if (action === 'give') {
    if (!(item in gifts)) return room
    const { hunger, happiness } = condition(room, move.target)
    const food = isFood(item)
    next.care = { ...room.care, [move.target]: {
      hunger: Math.max(0, hunger - (food ? 50 : 0)),
      happiness: Math.min(100, happiness + (food ? 15 : 35)),
    } }
    if ((move.target === 'purin' || move.target === 'muffin') && ['flan','cake','donut','ice','macaron','pancake','waffle','cookie'].includes(item)) {
      const looks = room.life?.looks
      next.life = { ...room.life, looks:{ ...looks, [move.target]:{ ...looks?.[move.target], dirty:true, clean:false } } }
    }
    const received = room.gifts[move.target]?.count ?? 0
    next.bag = { ...room.bag, [item]: count - 1 }
    next.gifts = { ...room.gifts, [move.target]: { last: item, count: received + 1 } }
  } else {
    return arrange(next, move.item, move.target, move.area ?? 'living')
  }
  return next
}
