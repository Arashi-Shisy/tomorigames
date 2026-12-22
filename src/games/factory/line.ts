export const names = {
  sponge: 'スポンジ', donut: 'ドーナツ', cookie: 'クッキー',
  cream: 'クリーム', choco: 'チョコ', berry: 'いちご',
  banana: 'バナナ', sprinkles: 'カラースプレー', candle: 'ろうそく',
  waffle: 'ワッフル', pancake: 'パンケーキ', macaron: 'マカロン',
  ice: 'いちごアイス', mint: 'チョコミントアイス', glaze: 'いちごソース',
  cherry: 'さくらんぼ', blueberry: 'ブルーベリー', star: 'ほしのラムネ',
}
export type Part = keyof typeof names
export const parts = Object.keys(names) as Part[]
export type Line = (Part | null)[]
export const slots = 6

export const orders: { name: string, recipe: Part[] }[] = [
  { name: 'クリームケーキ', recipe: ['sponge', 'cream'] },
  { name: 'チョコドーナツ', recipe: ['donut', 'choco'] },
  { name: 'いちごケーキ', recipe: ['sponge', 'cream', 'berry'] },
  { name: 'チョコバナナケーキ', recipe: ['sponge', 'choco', 'banana'] },
  { name: 'クリームサンド', recipe: ['cookie', 'cream', 'cookie'] },
  { name: 'にじいろドーナツ', recipe: ['donut', 'choco', 'sprinkles'] },
  { name: 'にだんケーキ', recipe: ['sponge', 'cream', 'sponge', 'cream'] },
  { name: 'おたんじょうびケーキ', recipe: ['sponge', 'cream', 'berry', 'candle'] },
  { name: 'いちごの クッキーサンド', recipe: ['cookie', 'cream', 'cookie', 'choco', 'berry'] },
  { name: 'アイスワッフル', recipe: ['waffle', 'ice'] },
  { name: 'ほしのマカロン', recipe: ['macaron', 'star'] },
  { name: 'ピンクのドーナツ', recipe: ['donut', 'glaze', 'cherry'] },
  { name: 'ミントクッキー', recipe: ['cookie', 'mint', 'blueberry'] },
  { name: 'バナナパンケーキ', recipe: ['pancake', 'cream', 'banana'] },
  { name: 'ダブルアイス', recipe: ['waffle', 'mint', 'ice', 'cherry'] },
  { name: 'ベリーベリーマカロン', recipe: ['macaron', 'cream', 'berry', 'blueberry'] },
  { name: 'おほしさまドーナツ', recipe: ['donut', 'glaze', 'sprinkles', 'star'] },
  { name: 'ミントのサンド', recipe: ['cookie', 'mint', 'cookie', 'star'] },
  { name: 'さくらんぼパンケーキ', recipe: ['pancake', 'pancake', 'cream', 'cherry', 'cherry'] },
  { name: 'いちごづくし', recipe: ['waffle', 'glaze', 'ice', 'berry', 'berry'] },
  { name: 'チョコとほしのタワー', recipe: ['donut', 'choco', 'donut', 'glaze', 'star'] },
  { name: 'もりのケーキ', recipe: ['sponge', 'cream', 'berry', 'cherry', 'blueberry'] },
  { name: 'バナナアイスワッフル', recipe: ['waffle', 'choco', 'ice', 'banana', 'cherry'] },
  { name: 'おいわいマカロン', recipe: ['macaron', 'cream', 'macaron', 'blueberry', 'candle'] },
  { name: 'さんだんパンケーキ', recipe: ['pancake', 'pancake', 'pancake', 'cream', 'berry', 'blueberry'] },
  { name: 'ゆめいろアイスサンド', recipe: ['cookie', 'ice', 'cookie', 'mint', 'cherry', 'star'] },
  { name: 'いちごのおしろ', recipe: ['sponge', 'cream', 'sponge', 'glaze', 'berry', 'candle'] },
  { name: 'にじいろワッフル', recipe: ['waffle', 'cream', 'waffle', 'choco', 'sprinkles', 'cherry'] },
  { name: 'よぞらのドーナツ', recipe: ['donut', 'glaze', 'donut', 'choco', 'blueberry', 'star'] },
  { name: 'おたんじょうびアイス', recipe: ['waffle', 'ice', 'mint', 'berry', 'candle', 'berry'] },
]

export function shuffleOrders(previous = -1, random = Math.random) {
  const deck = orders.map((_, index) => index)
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  if (deck[0] === previous) {
    const other = 1 + Math.floor(random() * (deck.length - 1))
    ;[deck[0], deck[other]] = [deck[other], deck[0]]
  }
  return deck
}

export function swap(line: Line, from: number, to: number) {
  const next = line.slice()
  next[to] = line[from]
  next[from] = line[to]
  return next
}

export function product(line: Line, through = line.length - 1) {
  return line.slice(0, through + 1).filter((part): part is Part => part !== null)
}

export function matches(dish: Part[], recipe: Part[]) {
  return dish.length === recipe.length && dish.every((part, i) => part === recipe[i])
}

// Separate arrival, dispensing and observation so the plate only changes at a nozzle.
export function sequence(line: Line) {
  return line.flatMap((part, slot) => [
    { slot, phase: 'move', duration: slot === 0 ? 240 : 420 },
    ...(part ? [
      { slot, phase: 'dispense', duration: 360 },
      { slot, phase: 'show', duration: 680 },
    ] : []),
  ])
}
