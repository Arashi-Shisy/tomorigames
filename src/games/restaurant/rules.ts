export const animals = ['rabbit', 'monkey', 'cat'] as const
export const badges = ['star', 'heart', 'flower'] as const
export const conditions = ['hungry', 'hot', 'birthday'] as const
export const menus = [
  ['carrot', 'banana', 'fish'],
  ['waffle', 'donut', 'cookie'],
  ['apple', 'berry', 'peach'],
  ['rice', 'sushi', 'fish'],
  ['ice', 'pudding', 'macaron'],
] as const
export const modes = ['orders', 'repair', 'free'] as const
export const labels = {
  rabbit: 'うさぎ', monkey: 'さる', cat: 'ねこ',
  star: 'ほし', heart: 'ハート', flower: 'はな',
  carrot: 'にんじん', banana: 'バナナ', fish: 'さかな', juice: 'ジュース', cake: 'ケーキ',
  waffle: 'ワッフル', donut: 'ドーナツ', cookie: 'クッキー',
  apple: 'りんご', berry: 'いちご', peach: 'もも', rice: 'おにぎり', sushi: 'おすし',
  ice: 'アイス', pudding: 'プリン', macaron: 'マカロン',
  hungry: 'ぺこぺこ', hot: 'あついひ', birthday: 'おたんじょうび',
  orders: 'おねがい', repair: 'おなおし', free: 'じゆう',
}

export type Mode = typeof modes[number]
export type Animal = typeof animals[number]
export type Badge = typeof badges[number]
export type Food = typeof menus[number][number]
export type Condition = typeof conditions[number]
export type Item = Food | 'juice' | 'cake'
export type Basis = 'animal' | 'badge'
export const keys = { animal: animals, badge: badges }
export type Rules = {
  basis: Basis
  meals: (Food | null)[]
  extras: Record<Condition, boolean>
}
export type Guest = { animal: Animal, badge: Badge, signs: Condition[], wants: Item[] }
export type Party = { mode: Mode, menu: number, guests: Guest[], rules: Rules }

export function emptyRules(): Rules {
  return { basis: 'animal', meals: [null, null, null], extras: { hungry: false, hot: false, birthday: false } }
}

export function serve(guest: Guest, rules: Rules) {
  const key = guest[rules.basis]
  const index = keys[rules.basis].findIndex(value => value === key)
  const main = rules.meals[index]
  const items: Item[] = main ? [main] : []
  const steps: { rule: Animal | Badge | Condition, items: Item[] }[] = [
    { rule: key, items: [...items] },
  ]
  for (const condition of conditions) {
    if (!guest.signs.includes(condition) || !rules.extras[condition]) continue
    if (condition === 'hungry') {
      if (main) items.push(main)
    } else {
      items.push(condition === 'hot' ? 'juice' : 'cake')
    }
    steps.push({ rule: condition, items: [...items] })
  }
  const happy = guest.wants.length
    ? items.length === guest.wants.length && guest.wants.every((item, i) => items[i] === item)
    : !!main
  return { steps, items, happy }
}

function shuffle<T>(values: readonly T[]) {
  const copy = [...values]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

// Construct the orders from one consistent program. After dealing, the only
// information needed to solve the puzzle is visible on the three tickets.
export function newParty(mode: Mode, previousMenu = -1): Party {
  const intro = mode === 'orders' && previousMenu < 0
  const menu = intro ? 0 : shuffle(menus.map((_, i) => i).filter(i => i !== previousMenu))[0]
  const basis = intro || (previousMenu !== 0 && Math.random() < .5) ? 'animal' : 'badge'
  const meals = intro ? [...menus[menu]] : shuffle(menus[menu])
  const extras = emptyRules().extras
  const signs = shuffle(conditions)
  extras[signs[0]] = true
  extras[signs[1]] = Math.random() < .5
  extras[signs[2]] = !intro && Math.random() < .5
  const visitors = intro ? [...animals] : shuffle(animals)
  const marks = shuffle(badges)
  // The other attribute repeats, so it cannot distinguish two different orders.
  if (!intro && basis === 'badge') visitors[1] = visitors[0]
  if (!intro && basis === 'animal') marks[1] = marks[0]
  // Sometimes two guests want the same main, but different side dishes.
  if (!intro && mode === 'orders' && Math.random() < .4) {
    const distinctKeys = basis === 'animal' ? visitors : marks
    const rows = keys[basis]
    const third = rows.findIndex(k => k === distinctKeys[2])
    meals[third] = meals[rows.findIndex(k => k === distinctKeys[0])]
  }
  const solution: Rules = { basis, meals, extras }
  const guests = visitors.map((animal, i): Guest => {
    const guest: Guest = { animal, badge: marks[i], signs: [signs[i]], wants: [] }
    if (!intro) {
      for (const sign of conditions) {
        if (sign !== signs[i] && Math.random() < .35) guest.signs.push(sign)
      }
    }
    if (mode !== 'free') guest.wants = serve(guest, solution).items
    return guest
  })
  const rules = emptyRules()
  if (mode === 'repair') {
    // Break exactly one decision, leaving the original orders intact.
    const bug = Math.floor(Math.random() * 7)
    if (bug < 3) meals[bug] = meals[(bug + 1) % 3]
    else if (bug < 6) extras[conditions[bug - 3]] = !extras[conditions[bug - 3]]
    else solution.basis = basis === 'animal' ? 'badge' : 'animal'
    return { mode, menu, guests: shuffle(guests), rules: solution }
  }
  return { mode, menu, guests: intro ? guests : shuffle(guests), rules }
}

export function hints(guests: Guest[]) {
  const basis = new Set(guests.map(g => g.animal)).size === 3 ? 'animal' : 'badge'
  const meals = keys[basis].map(key => guests.find(g => g[basis] === key)?.wants[0])
  const extras = {
    hungry: guests.some(g => g.wants.length > 1 && g.wants[0] === g.wants[1]),
    hot: guests.some(g => g.wants.includes('juice')),
    birthday: guests.some(g => g.wants.includes('cake')),
  }
  return { basis, meals, extras }
}
