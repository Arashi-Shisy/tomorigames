export const options = {
  いろ: ['あお', 'あか', 'きいろ', 'みどり'],
  かたち: ['まる', 'しかく', 'さんかく'],
  おおきさ: ['おおきい', 'ちいさい'],
  しるし: ['ほし', 'はあと', 'はな'],
  もよう: ['しましま', 'みずたま'],
  かず: ['ひとつ', 'ふたつ'],
  むき: ['うえ', 'した'],
  かお: ['えがお', 'なきがお'],
} as const

type Attribute = keyof typeof options
type Features = { [A in Attribute]: typeof options[A][number] }
export type Parcel = Partial<Features>
export type Value = Features[Attribute]
export type Card = Attribute | Value
export type Program = (Card | null)[]
export type Side = 0 | 1
type Pair = [Value, Value]
const attributes = Object.keys(options) as Attribute[]
const surfaces: Attribute[] = ['いろ', 'かたち', 'おおきさ', 'もよう']
const stickers: Attribute[] = ['しるし', 'かず', 'むき', 'かお']

function shuffle<T>(source: readonly T[]) {
  const cards = source.slice()
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = cards[i]
    cards[i] = cards[j]
    cards[j] = temp
  }
  return cards
}

function pair(attribute: Attribute, first: boolean): Pair {
  const values = options[attribute]
  const [left, right] = first ? values : shuffle<Value>(values)
  return [left, right]
}

export function newRound(index = 0) {
  const by = attributes[index % attributes.length]
  // Only one picture fits on the sticker. The three remaining attributes
  // describe the parcel itself, so every offered rule is visible on it.
  const sticker = stickers.includes(by) ? by : index === 0 ? 'しるし' : shuffle(stickers)[0]
  const others = shuffle(surfaces.filter(a => a !== by && (index > 0 || a !== 'もよう')))
  const choices = by === sticker ? others.slice(0, 3) : [sticker, ...others.slice(0, 2)]
  const signs = pair(by, index < attributes.length)
  const cards: Card[] = [by, ...signs]
  const parcels: Parcel[] = Array.from({ length: 5 }, (_, i) => ({ [by]: signs[(i + index) % 2] }))

  // The first two parcels go to different boxes. Give them the same
  // value for every distractor so no other attribute can solve the round.
  for (const attribute of choices) {
    const values = pair(attribute, index === 0)
    cards.push(attribute, ...values)
    const [a, b] = shuffle(values)
    const labels = [a, a, ...shuffle([b, b, Math.random() < .5 ? a : b])]
    parcels.forEach((parcel, i) => Object.assign(parcel, { [attribute]: labels[i] }))
  }
  return { index, by, signs, cards: shuffle(cards), parcels: shuffle(parcels) }
}

export type Round = ReturnType<typeof newRound>

// The robot reads only its cards. The box signs check the result separately.
export function route([key, left, right]: Program, parcel: Parcel): Side | null {
  if (!key || !(key in options)) return null
  const value = parcel[key as Attribute]
  return value === left ? 0 : value === right ? 1 : null
}

export function simulate(round: Round, program: Program) {
  const steps = []
  for (const parcel of round.parcels) {
    const side = route(program, parcel)
    const correct = side !== null && round.signs[side] === parcel[round.by]
    steps.push({ parcel, side, correct })
    if (!correct) break
  }
  return steps
}

export function feedback({ by, signs }: Round, [top, left, right]: Program) {
  if (top !== by) return { slot: 0, hint: 'うえは なにで わける？' }
  if (left === signs[1] && right === signs[0]) return { slot: 1, hint: 'ひだりと みぎが はんたいだよ' }
  if (left !== signs[0]) return { slot: 1, hint: 'ひだりの かんばんを みてね' }
  return { slot: 2, hint: 'みぎの かんばんを みてね' }
}
