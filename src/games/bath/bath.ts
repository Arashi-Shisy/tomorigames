export const tools = [
  ['soap', 'シャンプー', 'あわを つけよう'],
  ['shower', 'シャワー', 'どこに かける？'],
  ['duck', 'アヒル', 'あたまに のせる？'],
  ['boat', 'ふね', 'ぷかぷか〜'],
  ['bomb', 'にゅうよくざい', 'いろが かわった！'],
  ['gun', 'みずでっぽう', 'どこに うつ？'],
  ['towel', 'タオル', 'ふき ふき！'],
  ['dryer', 'ドライヤー', 'かわかそう'],
] as const

const pictures = import.meta.glob<string>('../../art/bath/*.webp', { eager: true, import: 'default' })
export const art = (id: string) => pictures['../../art/bath/' + id + '.webp']
export type Tool = typeof tools[number][0]
export type Point = { x: number, y: number }
export type Cup = 0 | 1
export type Toy = { kind: 'duck' | 'boat', x: number, row: number, head?: number }
export type Liquid = { amount: number, color: number }
export type Transfer = {
  from: Cup
  to: Cup | 'tub' | 'scoop'
  before: Liquid[]
  after: Liquid[]
  release?: Point
}
export const colors = ['#54cafa', '#fe93b4', '#9be381', '#bba2ff', '#ffbf59']
export const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(high, x))
export const distance = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y)
export const cupCenters = [{ x: 723, y: 408 }, { x: 892, y: 408 }]
export const heads = [{ x: 313, y: 155 }, { x: 534, y: 241 }]
export const capacity = 16
export const surface = (level: number) => 485 - level * 8
export const inTub = (p: Point) => p.x > 60 && p.x < 951 && p.y > 310 && p.y < 566

export interface Bath {
  level: number
  color: number
  flowing: boolean
  draining: boolean
  cups: Liquid[]
  foam: Point[]
  drops: Point[]
  toys: Toy[]
  drawing: string[]
}

export function freshBath(): Bath {
  return {
    level: 10, color: 0, flowing: false, draining: false,
    cups: [{ amount: .75, color: 0 }, { amount: 0, color: 0 }],
    foam: [], drops: [], toys: [{ kind: 'duck', x: 418, row: .75 }], drawing: [],
  }
}

// One cup is one unit of bath water. Excess runs back into the bath.
export function transfer(bath: Bath, from: Cup, to: Transfer['to']) {
  const cups = bath.cups.map(c => ({ ...c }))
  const source = cups[from]
  let level = bath.level
  if (to === 'scoop') {
    const amount = Math.min(1 - source.amount, level)
    if (amount > 0) source.color = bath.color
    level -= amount
    source.amount += amount
  } else {
    let excess = source.amount
    if (to !== 'tub') {
      const target = cups[to]
      const amount = Math.min(1 - target.amount, source.amount)
      if (amount >= target.amount) target.color = source.color
      target.amount += amount
      excess -= amount
    }
    level = Math.min(capacity, level + excess)
    source.amount = 0
  }
  return { ...bath, level, cups }
}

export function toyPoint(toy: Toy, level: number): Point {
  if (toy.head !== undefined) {
    const head = heads[toy.head]
    return { x: head.x, y: head.y - 28 }
  }
  const y = surface(level)
  return { x: toy.x, y: y + (510 - y) * toy.row }
}

export function putToy(bath: Bath, kind: Toy['kind'], at?: Point, moving = -1) {
  const toys = bath.toys.filter((_, i) => i !== moving)
  // Spread successive toys over the whole pool, even on repeated button taps.
  const n = toys.length
  const y = surface(bath.level)
  const toy: Toy = {
    kind, x: at ? clamp(at.x, 166, 611) : 176 + (n * 173) % 430,
    row: at ? clamp((at.y - y) / (510 - y), 0, 1) : (n % 4) / 3,
  }
  if (at && kind === 'duck') {
    const head = heads.findIndex(p => distance(at, p) < 92)
    if (head >= 0) {
      toy.head = head
      const previous = toys.find(t => t.head === head)
      if (previous) toys[toys.indexOf(previous)] = { ...previous, head: undefined }
    }
  }
  return { ...bath, toys: [...toys, toy] }
}

export function wash(bath: Bath, tool: Tool, p: Point) {
  const foam = bath.foam
  const drops = bath.drops
  const onBody = Math.hypot((p.x - 313) / 135, (p.y - 312) / 157) < 1 ||
    Math.hypot((p.x - 534) / 83, (p.y - 350) / 112) < 1
  if (tool === 'soap') {
    if (p.y < 120 || p.y > 545 || p.x < 80 || p.x > 926) return bath
    return { ...bath, foam: [...foam.filter(q => distance(p, q) > 15), p] }
  }
  const spray = tool === 'shower' || tool === 'gun'
  const radius = tool === 'gun' ? 43 : tool === 'dryer' ? 120 : 77
  const away = (q: Point) => distance(p, q) > radius
  return {
    ...bath,
    foam: tool === 'dryer' ? foam : foam.filter(away),
    drops: spray ? onBody ? [...drops.filter(q => distance(p, q) > 37), p] : drops : drops.filter(away),
  }
}
