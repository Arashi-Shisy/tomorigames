export const gifts = {
  bear: { name: 'くまさん', price: 5 },
  flan: { name: 'プリン', price: 3 },
  star: { name: 'おほしさま', price: 2 },
  duck: { name: 'あひる', price: 4 },
  plane: { name: 'ひこうき', price: 6 },
  donut: { name: 'ドーナツ', price: 3 },
  rocket: { name: 'ロケット', price: 6 },
  cake: { name: 'ケーキ', price: 5 },
}
export const furniture = {
  sofa: { name: 'ソファ', price: 10 },
  plant: { name: 'うえきばち', price: 5 },
  books: { name: 'ほんだな', price: 10 },
  piano: { name: 'ピアノ', price: 15 },
  blocks: { name: 'つみき', price: 5 },
  balls: { name: 'ボールかご', price: 10 },
  house: { name: 'おうち', price: 15 },
  tent: { name: 'テント', price: 15 },
  bench: { name: 'ベンチ', price: 8 },
  futon: { name: 'おふとん', price: 10 },
  chest: { name: 'おもちゃばこ', price: 8 },
  cushion: { name: 'クッション', price: 5 },
}
export const clothes = {
  school: { name: 'ようちえん', price: 5 },
  pilot: { name: 'ひこうし', price: 8 },
  royal: { name: 'おうさま', price: 10 },
  space: { name: 'うちゅうふく', price: 10 },
}
export const items = { ...gifts, ...furniture, ...clothes }
export const residents = {
  purin: { name: 'プリン', thanks: 'うれしいな〜' },
  tomori: { name: 'ともり', thanks: 'やったあ！' },
  muffin: { name: 'マフィン', thanks: 'ありがとう！' },
}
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

export const rewardCoins = 1

export const prizes = {
  snow: 'star', pudding: 'flan', delivery: 'plane', dance: 'donut',
  doctor: 'bear', hide: 'cake', bath: 'duck', bedtime: 'bear',
  blocks: 'rocket', kindergarten: 'duck', meal: 'flan', shoot: 'rocket',
  study: 'star', factory: 'donut', restaurant: 'cake',
} as const satisfies Record<string, Gift>

export type Move =
  | { action: 'earn', item: Gift }
  | { action: 'buy', item: Item }
  | { action: 'give', item: Gift, target: Resident }
  | { action: 'dress', item: Outfit, target: Resident }
  | { action: 'place', item: Furniture, target: Slot | 'bag' }

export const friends = Object.keys(residents) as Resident[]
export const places = Object.keys(slots) as Slot[]
export function isFood(item: Gift) {
  return item === 'flan' || item === 'cake' || item === 'donut'
}

type Care = { hunger: number, happiness: number }
export type Room = {
  // Old offline snapshots have neither field until their next sync.
  care_at?: string
  care?: Partial<Record<Resident, Care>>
  outfits?: Partial<Record<Resident, Clothing>>
  revision: number
  coins: number
  bag: Partial<Record<Item, number>>
  gifts: Partial<Record<Resident, { last: Gift, count: number }>>
  furniture: Partial<Record<Slot, Furniture>>
}

export const initial: Room = {
  revision: 0, coins: 10, bag: { bear: 1, flan: 1, sofa: 1, plant: 1, bench: 1, chest: 1, futon: 1 },
  gifts: {}, care: {}, outfits: {},
  furniture: { left: 'sofa', right: 'plant', backB: 'bench', frontA: 'chest', frontC: 'futon' },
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
  for (const who of friends) {
    const { hunger, happiness } = condition(room, who)
    care[who] = {
      hunger: Math.min(100, hunger + 2 * elapsed),
      happiness: Math.max(0, happiness - elapsed),
    }
  }
  return { ...room, care, care_at: new Date(start + elapsed * hour).toISOString() }
}

// Apply the same rules as tomori_play while the tablet is offline.
export function apply(room: Room, move: Move): Room {
  const { item, action } = move
  const next = { ...room, revision: room.revision + 1 }
  if (action === 'dress') {
    next.outfits = { ...room.outfits }
    if (item === 'usual') delete next.outfits[move.target]
    else if (room.bag[item]) next.outfits[move.target] = item
    else return room
    return next
  }
  const count = room.bag[item] ?? 0
  if (action === 'buy' || action === 'earn') {
    const price = items[item].price
    if (action === 'buy' && (room.coins < price || (!(item in gifts) && count))) return room
    if (action === 'earn') {
      next.care = {}
      for (const who of friends) {
        const { hunger, happiness } = condition(room, who)
        next.care[who] = { hunger: Math.min(100, hunger + 10), happiness: Math.max(0, happiness - 5) }
      }
    }
    next.coins += action === 'earn' ? rewardCoins : -price
    next.bag = { ...room.bag, [item]: count + 1 }
  } else if (!count) {
    return room
  } else if (action === 'give') {
    const { hunger, happiness } = condition(room, move.target)
    const food = isFood(item)
    next.care = { ...room.care, [move.target]: {
      hunger: Math.max(0, hunger - (food ? 50 : 0)),
      happiness: Math.min(100, happiness + (food ? 15 : 35)),
    } }
    const received = room.gifts[move.target]?.count ?? 0
    next.bag = { ...room.bag, [item]: count - 1 }
    next.gifts = { ...room.gifts, [move.target]: { last: item, count: received + 1 } }
  } else {
    next.furniture = { ...room.furniture }
    for (const spot of places) {
      if (room.furniture[spot] === item) delete next.furniture[spot]
    }
    if (move.target !== 'bag') next.furniture[move.target] = move.item
  }
  return next
}
