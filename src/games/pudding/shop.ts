export const ingredients = ['たまご', 'ぎゅうにゅう', 'さとう']
export const colors = ['きいろ', 'ピンク', 'みどり', 'むらさき']
export const shapes = ['まる', 'ハート', 'ほし', 'おはな']
export const prices = [10, 50, 100]
export const mixingTurns = 6

export type Pudding = { color: number, shape: number, extra?: number }
type Sale =
  | { step: 'waiting' }
  | { step: 'price', slot: number }
  | { step: 'paying' | 'paid' | 'eating', slot: number, price: number }

export type Shop = {
  added: number[]
  turns: number
  recipe: Pudding
  tray: Pudding[]
  viewing: number | null
  plates: (Pudding | null)[]
  selected: number
  customer: 0 | 1
  sale: Sale
}

export const initial: Shop = {
  added: [], turns: 0, recipe: { color: 0, shape: 0 },
  tray: [], viewing: null, plates: [null, null, null],
  selected: -1, customer: 1, sale: { step: 'waiting' },
}

export type Action =
  | { type: 'add', ingredient: number }
  | { type: 'more' }
  | { type: 'stir', turns: number }
  | { type: 'finish' | 'cook' | 'offer' | 'paid' | 'thank' | 'eaten' | 'reset' }
  | { type: 'color' | 'shape' | 'view', index: number }
  | { type: 'place' | 'select', slot: number }
  | { type: 'charge', price: number }

export function update(shop: Shop, action: Action): Shop {
  const { added, turns, recipe, tray, viewing, plates, selected, sale } = shop
  switch (action.type) {
    case 'add':
      if (turns >= mixingTurns || added.includes(action.ingredient)) return shop
      return { ...shop, added: [...added, action.ingredient] }
    case 'more':
      return turns < mixingTurns ? shop : { ...shop, recipe: { ...recipe, extra: Math.min(4,(recipe.extra ?? 0) + 1) } }
    case 'stir':
      return added.length === ingredients.length && turns < mixingTurns
        ? { ...shop, turns: Math.min(mixingTurns, turns + action.turns) } : shop
    case 'color':
    case 'shape':
      return { ...shop, recipe: { ...recipe, [action.type]: action.index } }
    case 'finish':
      if (turns < mixingTurns) return shop
      return { ...shop, added: [], turns: 0, recipe: initial.recipe,
        tray: [...tray, recipe], viewing: tray.length }
    case 'view':
      return { ...shop, viewing: action.index }
    case 'cook':
      return { ...shop, viewing: null }
    case 'place': {
      if (viewing === null || !tray[viewing] || plates[action.slot] !== null) return shop
      const remaining = tray.filter((_, i) => i !== viewing)
      return { ...shop,
        plates: plates.map((dish, i) => i === action.slot ? tray[viewing] : dish),
        selected: selected < 0 ? action.slot : selected,
        tray: remaining, viewing: remaining.length ? Math.min(viewing, remaining.length - 1) : null }
    }
    case 'select':
      return sale.step === 'waiting' && plates[action.slot] ? { ...shop, selected: action.slot } : shop
    case 'offer':
      return sale.step === 'waiting' && plates[selected]
        ? { ...shop, sale: { step: 'price', slot: selected } } : shop
    case 'charge':
      return sale.step === 'price' && prices.includes(action.price)
        ? { ...shop, sale: { ...sale, step: 'paying', price: action.price } } : shop
    case 'paid':
      return sale.step === 'paying' ? { ...shop, sale: { ...sale, step: 'paid' } } : shop
    case 'thank':
      return sale.step === 'paid' ? { ...shop, sale: { ...sale, step: 'eating' } } : shop
    case 'eaten': {
      if (sale.step !== 'eating') return shop
      const next = plates.map((dish, i) => i === sale.slot ? null : dish)
      return { ...shop, plates: next, selected: next.findIndex(Boolean),
        customer: shop.customer === 1 ? 0 : 1, sale: { step: 'waiting' } }
    }
    case 'reset':
      return initial
  }
}
