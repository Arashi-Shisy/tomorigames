import test from 'node:test'
import assert from 'node:assert/strict'
import { matches, orders, parts, product, sequence, shuffleOrders, slots, swap } from '../src/games/factory/line.ts'

test('シャッフルは全注文を一度ずつ出し、周をまたいでも同じ注文を続けない', () => {
  const first = shuffleOrders(-1, () => 0)
  const second = shuffleOrders(first.at(-1), () => 0.999)
  for (const deck of [first, second]) {
    assert.deepEqual(deck.slice().sort((a, b) => a - b), orders.map((_, i) => i))
  }
  assert.notDeepEqual(first, second)
  assert.notEqual(first.at(-1), second[0])
})

test('全素材が注文に登場し、6工程や同じ機械を繰り返す注文もある', () => {
  const recipes = orders.map(order => order.recipe)
  assert.deepEqual(new Set(recipes.flat()), new Set(parts))
  assert.equal(new Set(recipes.map(recipe => recipe.join(','))).size, orders.length)
  assert.ok(recipes.some(recipe => recipe.length === slots && new Set(recipe).size < slots))
})

test('すべての注文を棚の機械と6枠だけで作れる', () => {
  for (const { recipe } of orders) {
    assert.ok(recipe.length <= slots && recipe.every(part => parts.includes(part)))
    const line = recipe.concat(Array(slots - recipe.length).fill(null))
    assert.ok(matches(product(line), recipe))
    assert.ok(!matches(product(line).slice(1), recipe))
    assert.ok(!matches([...recipe, 'cream'], recipe))
  }
})

test('移動と交換で変わるのは指定した2か所だけ', () => {
  const line = ['cream', null, 'sponge', null, null, null]
  const moved = swap(line, 0, 1)
  assert.deepEqual(moved, [null, 'cream', 'sponge', null, null, null])
  assert.ok(!matches(product(moved), orders[0].recipe))
  assert.ok(matches(product(swap(moved, 1, 2)), orders[0].recipe))
  assert.equal(line[0], 'cream')
})

test('空き枠を通過し、順序や重複を変えずに何度でも同じお菓子を作る', () => {
  const line = ['candle', null, 'sponge', 'berry', 'cream', 'cream']
  const steps = sequence(line)
  assert.deepEqual(steps.filter(s => s.phase === 'move').map(s => s.slot), [0,1,2,3,4,5])
  const processed = steps.filter(s => s.phase === 'show')
  assert.deepEqual(processed.map(s => line[s.slot]), ['candle', 'sponge', 'berry', 'cream', 'cream'])
  for (const {slot} of processed) {
    assert.deepEqual(product(line, slot), [...product(line, slot - 1), line[slot]])
  }
  assert.deepEqual(sequence(line), steps)
  assert.deepEqual(product(Array(slots).fill('berry')), Array(slots).fill('berry'))
})
