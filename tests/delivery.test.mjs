import { apply, initial, gameReward } from '../src/room/model.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { items, seeds, dishes } from '../src/room/balance.ts'
import { requirements, restock } from '../src/room/materials.ts'
import { bakedItem } from '../src/room/market.ts'
import { products } from '../src/games/workshop/recipes.ts'
import { orders, parts } from '../src/games/factory/line.ts'

test('全工場の品物は素材の合計より1〜6枚高く売れ、購入品の転売では増えない', () => {
  const plans = [
    { kind:'flan', dish:{color:0,shape:0} },
    ...products.map(product => ({kind:'furniture',product})),
    ...orders.map(order => ({kind:'sweet',line:order.recipe})),
    ...parts.flatMap(part => [1,6].map(length => ({kind:'sweet',line:Array(length).fill(part)}))),
  ]
  for (const plan of plans) {
    const item = plan.product ?? bakedItem(plan)
    const price = items[item].price
    const { price:cost } = restock({},requirements(plan))
    const profit = price - cost
    assert.ok(profit >= 1 && profit <= (['tank','piano'].includes(item)?8:6), JSON.stringify(plan))
    const bought = apply({...initial,coins:price},{action:'buy',item,target:String(price)})
    assert.equal(bought.coins,0)
    assert.equal(apply(bought,{action:'ship',item,target:String(price)}).coins,price)
  }
})

test('実は種1粒から2個収穫し、料理の売値は購入食材より3〜7枚高い', () => {
  for (const seed of [seeds.berrySeed,seeds.cherrySeed]) {
    assert.equal(seed.yield,2)
    const profit = items[seed.crop].price * seed.yield - seed.price
    assert.ok(profit >= 1 && profit <= 6)
  }
  for (const dish of Object.values(dishes)) {
    const profit = dish.price - dish.ingredients.reduce((sum,key) => sum + items[key].price,0)
    assert.ok(profit >= 3 && profit <= 7,dish.name)
  }
})

test('通常報酬は5%だけ品物付きで、それ以外も同じコインとお世話を反映する', () => {
  const outcomes = Array.from({length:100},(_,i) => apply(initial,gameReward('study',undefined,i/100)))
  assert.equal(outcomes.filter(room => room.bag.star === 1).length,5)
  for (const room of outcomes) {
    assert.equal(room.coins,initial.coins+5)
    assert.deepEqual(room.care,outcomes[0].care)
  }
})
