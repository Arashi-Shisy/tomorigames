import { round, type Appointment } from './round'
import friends from '../../art/customers.webp'
import animals from '../../art/patients.webp'

export const tools = [
  { id: 'scope', name: 'ちょうしんき', hint: 'むねに ぴたっ' },
  { id: 'thermometer', name: 'たいおんけい', hint: 'わきに はさんで' },
  { id: 'plaster', name: 'ばんそうこう', hint: 'どこに はる？' },
  { id: 'wrap', name: 'ほうたい', hint: 'ぐるぐる まいて' },
  { id: 'medicine', name: 'おくすり', hint: 'なにいろに する？' },
  { id: 'tweezers', name: 'ピンセット', hint: 'とげを ひっぱって' },
] as const

export type Tool = typeof tools[number]['id']
export const patterns = ['いちご', 'ほし', 'くま', 'うさぎ', 'ハート', 'にじ',
  'きょうりゅう', 'くるま', 'おはな', 'ねこ', 'おつきさま', 'プリン']
export const colors = ['ピンク', 'きいろ', 'みどり', 'あお']

// Positions are percentages of the same square in both poses.
export const patients = [
  { name: 'くま', sheet: animals, position: [0, 0], smile: [0, 100], chest: 60 },
  { name: 'マフィン', sheet: friends, position: [2, 100], smile: [97.7, 100], chest: 55 },
  { name: 'うさぎ', sheet: animals, position: [50, 0], smile: [50, 100], chest: 62 },
  { name: 'プリン', sheet: friends, position: [2, 0], smile: [97.7, 0], chest: 53 },
  { name: 'ねこ', sheet: animals, position: [100, 0], smile: [100, 100], chest: 60 },
]
export type Point = { x: number, y: number }
export const thorn = { x: 73, y: 65 }
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const inside = ({ x, y }: Point) => x >= 0 && x <= 100 && y >= 0 && y <= 100
export const place = ({ x, y }: Point) => ({ left: x + '%', top: y + '%' })

// Sample the pose worn after sticking a plaster. Move near misses inward
// until the center of the plaster actually touches the character.
export function silhouette(sheet: HTMLImageElement, [x, y]: number[]) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 100
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(sheet, -2 * x, -y, 300, 200)
  const pixels = ctx.getImageData(0, 0, 100, 100).data
  return (at: Point) => {
    for (let step = 0; step < 70; step++) {
      const x = at.x + (50 - at.x) * step / 70
      const y = at.y + (50 - at.y) * step / 70
      if (x < 100 && y < 100 && pixels[4 * (Math.floor(y) * 100 + Math.floor(x)) + 3] > 160) return { x, y }
    }
    return at
  }
}

export type Dressing = Point & { angle: number, pattern?: number }
export interface Visit extends Appointment {
  waiting: Appointment[]
  tool: Tool
  pattern: number
  color: number
  dressings: Dressing[]
  pulled: boolean
  cared: boolean
}
export function arrive(previous?: Visit, restart = false): Visit {
  const [current, ...waiting] = !restart && previous?.waiting.length
    ? previous.waiting : round(patients.length, previous)
  return { ...current, waiting, tool: 'scope', dressings: [], pulled: false, cared: false, color: 0, pattern: 0 }
}

export function dress(point: Point, index: number, pattern?: number): Dressing {
  const angles = pattern === undefined ? [-5, 6, -3, 2] : [-14, 10, -5, 19, 0]
  return { ...point, angle: angles[index % angles.length], pattern }
}

