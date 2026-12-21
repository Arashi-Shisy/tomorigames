export const activities = {
  hello: 'あさのかい', draw: 'おえかき', music: 'おんがく', play: 'そとあそび',
  garden: 'おはな', lunch: 'きゅうしょく', nap: 'おひるね', bye: 'おかえり',
}
export type Activity = keyof typeof activities
export const schedule = Object.keys(activities) as Activity[]
export const names = { purin: 'プリン', muffin: 'マフィン' }
export const pupils = ['purin', 'muffin'] as const
export type Pupil = typeof pupils[number]
export const foods = {
  rice: 'おにぎり', shrimp: 'エビフライ', broccoli: 'ブロッコリー',
  berry: 'いちご', pudding: 'プリン', milk: 'ぎゅうにゅう',
}
export type Food = keyof typeof foods
export const menu = Object.keys(foods) as Food[]
export const badges = { heart: 'ハート', star: 'ほし', blossom: 'さくら' }
export type Badge = keyof typeof badges | 'yellow' | 'pink' | 'blue'
export const flowers = [
  { name: 'ひまわり', plant: 'sunflower', badge: 'yellow' },
  { name: 'チューリップ', plant: 'tulip', badge: 'pink' },
  { name: 'デイジー', plant: 'daisy', badge: 'blue' },
] as const
export const presents = ['pilot', 'royal', 'space'] as const
export type Present = typeof presents[number]
export type Stroke = { color: string, path: string }
export const counters = { berry: 'いちご', star: 'ほし', pudding: 'プリン' }
export type Counter = keyof typeof counters
export type PupilState = {
  here: boolean
  badge?: Badge
  wish: Activity
  request: Food
  fed: boolean
  sleeping: boolean
  blanket: boolean
  bear: boolean
}
export type Day = {
  scene: Activity
  children: Record<Pupil, PupilState>
  stickers: Activity[]
  art: Stroke[]
  counting: boolean
  counters: Counter[]
  tune: number[]
  pots: number[]
  dark: boolean
  catcher?: Pupil
  bubbles: number[]
  present: Present
  opened: boolean
}

export function pick<T>(list: readonly T[], except?: T) {
  const pool = list.filter(item => item !== except)
  return pool[Math.floor(Math.random() * pool.length)]
}

function pupil(wish: Activity, request: Food): PupilState {
  return { wish, request, here: false, fed: false, sleeping: false, blanket: false, bear: false }
}

export function newDay(last?: Present): Day {
  const choices = schedule.filter(item => item !== 'hello' && item !== 'bye')
  const wish = pick(choices)
  const meal = pick(menu)
  return {
    scene: 'hello', stickers: [], art: [], counting: false, counters: [], tune: [], pots: [0, 0, 0], dark: false, bubbles: [],
    children: { purin: pupil(wish, meal), muffin: pupil(pick(choices, wish), pick(menu, meal)) },
    present: pick(presents, last), opened: false,
  }
}

export function updatePupil(day: Day, id: Pupil, patch: Partial<PupilState>) {
  return { ...day.children, [id]: { ...day.children[id], ...patch } }
}

// Each stamp records a shared experience, even if the children later wake up or give a flower away.
export function record(day: Day, changes: Partial<Day>, performed = false): Day {
  const next = { ...day, ...changes }
  const { purin, muffin } = next.children
  const earned = {
    hello: purin.here && muffin.here,
    lunch: purin.fed && muffin.fed,
    nap: purin.sleeping && muffin.sleeping,
    draw: next.art.length > 0,
    music: performed,
    play: performed,
    garden: next.pots.includes(3),
    bye: false,
  }
  if (earned[day.scene] && !day.stickers.includes(day.scene)) next.stickers = [...day.stickers, day.scene]
  return next
}

export function water(pots: number[], index: number) {
  return pots.map((stage, i) => i === index ? Math.min(3, stage + 1) : stage)
}

export function giveFlower(day: Day, index: number, id: Pupil) {
  if (day.pots[index] !== 3) return day
  return {
    ...day, pots: day.pots.map((stage, i) => i === index ? 0 : stage),
    children: updatePupil(day, id, { badge: flowers[index].badge }),
  }
}

export function addNote(tune: number[], note: number) {
  return [...tune.slice(-11), note]
}
