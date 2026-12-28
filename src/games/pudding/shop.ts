export const ingredients = ['たまご', 'ぎゅうにゅう', 'さとう']
export const colors = ['きいろ', 'ピンク', 'みどり', 'むらさき']
export const shapes = ['まる', 'ハート', 'ほし', 'おはな']
export const mixingTurns = 6

export type Pudding = { color: number, shape: number, extra?: number }
export type Shop = { added:number[], turns:number, recipe:Pudding }
export const initial: Shop = { added:[], turns:0, recipe:{ color:0, shape:0 } }
export type Action =
  | { type:'add', ingredient:number }
  | { type:'stir', turns:number }
  | { type:'more' | 'finish' | 'reset' }
  | { type:'color' | 'shape', index:number }

export function update(shop:Shop, action:Action): Shop {
  const { added, turns, recipe } = shop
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
    case 'reset': return initial
  }
}
