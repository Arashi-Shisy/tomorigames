import test from 'node:test'
import assert from 'node:assert/strict'
import { animals, conditions, emptyRules, hints, menus, newParty, serve } from '../src/games/restaurant/rules.ts'

test('3匹と8通りの状況で、条件をオフにすると主菜だけを配る', () => {
  const rules = { ...emptyRules(), meals: menus[0] }
  for (const [i, animal] of animals.entries()) {
    for (let mask = 0; mask < 8; mask++) {
      const signs = conditions.filter((_, n) => mask & (1 << n))
      const result = serve({ animal, signs, badge: 'star', wants: [menus[0][i]] }, rules)
      assert.deepEqual(result.items, [menus[0][i]])
      assert.ok(result.happy)
    }
  }
})

test('未設定なら空皿、間違った組み合わせもそのまま配膳する', () => {
  const rules = emptyRules()
  const guest = { animal: 'rabbit', badge: 'heart', signs: ['hungry'], wants: ['carrot','carrot'] }
  assert.deepEqual(serve(guest, rules).items, [])
  rules.meals[0] = 'fish'
  rules.extras.hungry = true
  const wrong = serve(guest, rules)
  assert.deepEqual(wrong.items, ['fish', 'fish'])
  assert.equal(wrong.happy, false)
  rules.meals[0] = 'carrot'
  assert.ok(serve(guest, rules).happy)
})

test('同じうさぎでも印で配り分ける。追加条件は多過ぎても足りなくても見比べられる', () => {
  const rules = { basis: 'badge', meals: menus[0], extras: { hungry: true, hot: true, birthday: true } }
  const guest = { animal: 'rabbit', badge: 'heart', signs: conditions, wants: ['banana', 'banana', 'juice', 'cake'] }
  const result = serve(guest, rules)
  assert.deepEqual(result.steps, [
    { rule: 'heart', items: ['banana'] },
    { rule: 'hungry', items: ['banana', 'banana'] },
    { rule: 'hot', items: ['banana', 'banana', 'juice'] },
    { rule: 'birthday', items: ['banana', 'banana', 'juice', 'cake'] },
  ])
  assert.ok(result.happy)
  assert.equal(serve({ ...guest, wants: ['banana'] }, rules).happy, false)
  assert.equal(serve({ ...guest, badge: 'flower' }, rules).items[0], 'fish')
  rules.extras.hot = false
  assert.equal(serve(guest, rules).happy, false)
})

test('メニューが続けて重ならず、全員の注文を一つの設定で作れる。おなおしは必ず一か所違う', () => {
  for (const mode of ['orders', 'repair']) {
    let previous = -1
    for (let n = 0; n < 300; n++) {
      const { menu, rules, guests } = newParty(mode, previous)
      assert.notEqual(menu, previous)
      const solution = hints(guests)
      assert.ok(solution.meals.every(food => menus[menu].includes(food)))
      assert.ok(guests.every(g => serve(g, solution).happy))
      if (mode === 'repair') {
        const differences = Number(solution.basis !== rules.basis)
          + conditions.filter(c => solution.extras[c] !== rules.extras[c]).length
          + rules.meals.filter((food, i) => solution.meals[i] !== food).length
        assert.equal(differences, 1)
        assert.ok(guests.some(g => !serve(g, rules).happy))
      }
      previous = menu
    }
  }
})

test('じゆうは固定注文なし。自分で決めた組み合わせを出せる', () => {
  const { guests, rules } = newParty('free')
  rules.meals = ['ice', 'ice', 'ice']
  for (const guest of guests) {
    assert.deepEqual(guest.wants, [])
    assert.deepEqual(serve(guest, rules).items, ['ice'])
    assert.ok(serve(guest, rules).happy)
  }
})
