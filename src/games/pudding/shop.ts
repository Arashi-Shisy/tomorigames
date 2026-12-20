export const ingredients = ['たまご', 'ぎゅうにゅう', 'さとう']
export const colors = ['きいろ', 'ピンク', 'みどり', 'むらさき']
export const shapes = ['まる', 'ハート', 'ほし', 'おはな']
export const prices = [10, 50, 100]

export type Pudding = { color: number, shape: number }
type Sale =
  | { step: 'waiting' }
  | { step: 'price', slot: number }
  | { step: 'paying' | 'paid' | 'eating', slot: number, price: number }

export type Shop = {
  added: number[]
  mixed: boolean
  recipe: Pudding
  tray: Pudding[]
  viewing: number | null
  plates: (Pudding | null)[]
  selected: number
  customer: 0 | 1
  sale: Sale
}

export const initial: Shop = {
  added: [], mixed: false, recipe: { color: 0, shape: 0 },
  tray: [], viewing: null, plates: [null, null, null],
  selected: -1, customer: 1, sale: { step: 'waiting' },
}

export type Action =
  | { type: 'add', ingredient: number }
  | { type: 'mix' | 'finish' | 'cook' | 'offer' | 'paid' | 'thank' | 'eaten' | 'reset' }
  | { type: 'color' | 'shape' | 'view', index: number }
  | { type: 'place' | 'select', slot: number }
  | { type: 'charge', price: number }

export function update(shop: Shop, action: Action): Shop {
  const { added, mixed, recipe, tray, viewing, plates, selected, sale } = shop
  switch (action.type) {
    case 'add':
      if (mixed || added.includes(action.ingredient)) return shop
      return { ...shop, added: [...added, action.ingredient] }
    case 'mix':
      return added.length === ingredients.length ? { ...shop, mixed: true } : shop
    case 'color':
    case 'shape':
      return { ...shop, recipe: { ...recipe, [action.type]: action.index } }
    case 'finish':
      if (!mixed) return shop
      return { ...shop, added: [], mixed: false, recipe: initial.recipe,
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
