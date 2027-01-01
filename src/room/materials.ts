import { names, product } from '../games/factory/line.ts'
import { materials, pattern, type Material, type Product } from '../games/workshop/recipes.ts'
import { furniturePrices, items } from './balance.ts'
import type { Batch } from './market.ts'

export const puddingParts = { egg:'たまご', milk:'ぎゅうにゅう', sugar:'さとう' }
export const labels = { ...puddingParts, ...names, box:'おかしの はこ', ...materials }
export type Resource = keyof typeof labels
export type Stock = Partial<Record<Resource, number>>
export const divisible = ['egg','milk','banana','berry','cherry'] as const
export type Whole = typeof divisible[number]
export const unitPrice = (key: Resource) => key in materials ? furniturePrices[key as Material] : key === 'box' ? 5 : key in names ? 1 : 2
export const portions = (key: Whole) => Math.ceil(items[key].price / unitPrice(key))
export type Plan = Batch | { kind:'furniture', product: Product,quantity?:1|2 }

export function requirements(plan: Plan) {
  const keys: Resource[] = plan.kind === 'flan' ? ['egg','milk','sugar']
    : plan.kind === 'sweet' ? ['box', ...product(plan.line)]
    : [...pattern(plan.product)].filter(key => key !== '.') as Material[]
  const counts: Stock = {}
  for (const key of keys) counts[key] = (counts[key] ?? 0) + 1
  if(plan.kind==='furniture' && plan.quantity===2) for(const key of Object.keys(counts) as Resource[])counts[key]=counts[key]!*2
  return counts
}

export function restock(stock: Stock = {}, needs: Stock) {
  const order: Stock = {}
  let price = 0
  for (const key of Object.keys(needs) as Resource[]) {
    const missing = needs[key]! - (stock[key] ?? 0)
    if (missing > 0) {
      order[key] = missing
      price += missing * unitPrice(key)
    }
  }
  return { order, price }
}
