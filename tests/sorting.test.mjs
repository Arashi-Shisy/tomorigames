import test from 'node:test'
import assert from 'node:assert/strict'
import { newRound, options, route, simulate, feedback } from '../src/games/sorting/rules.ts'

test('絵の指示が毎回変わり、両方の箱に荷物が届く', () => {
  const attributes = Object.keys(options)
  assert.equal(attributes.length, 8)
  for (let index = 0; index < 32; index++) {
    const round = newRound(index)
    assert.equal(round.by, attributes[index % attributes.length])
    assert.equal(round.cards.length, 12)
    assert.equal(new Set(round.cards).size, 12)
    const keys = round.cards.filter(card => card in options)
    assert.equal(keys.length, 4)
    assert.equal(keys.filter(key => ['しるし', 'かお', 'むき', 'かず'].includes(key)).length, 1)
    for (const key of keys) {
      const values = new Set(round.parcels.map(parcel => parcel[key]))
      assert.equal(values.size, 2)
      for (const value of values) {
        assert.ok(options[key].includes(value))
        assert.ok(round.cards.includes(value))
      }
    }
    assert.equal(round.parcels.length, 5)
    for (const sign of round.signs) {
      assert.ok(round.parcels.filter(parcel => parcel[round.by] === sign).length >= 2)
    }
  }
})

test('12枚から3枚を選ぶ全1320通りで、5個とも正しい箱に届く組み合わせは一つ', () => {
  for (let index = 0; index < 24; index++) {
    const round = newRound(index)
    const solutions = []
    for (const top of round.cards) {
      for (const left of round.cards) {
        for (const right of round.cards) {
          const program = [top, left, right]
          if (new Set(program).size < 3) continue
          const steps = simulate(round, program)
          if (steps.every(step => step.correct)) {
            assert.equal(steps.length, 5)
            solutions.push(program)
          } else {
            assert.equal(steps.at(-1).correct, false)
          }
        }
      }
    }
    assert.deepEqual(solutions, [[round.by, ...round.signs]])
  }
})

test('看板とは独立してカードどおりに進み、当てはまらなければ止まる', () => {
  const parcel = { いろ: 'あお', かたち: 'しかく', おおきさ: 'おおきい', しるし: 'はな' }
  assert.equal(route(['いろ', 'あお', 'あか'], parcel), 0)
  assert.equal(route(['かたち', 'まる', 'しかく'], parcel), 1)
  assert.equal(route(['しるし', 'ほし', 'はあと'], parcel), null)
  assert.equal(route(['あお', 'いろ', 'あか'], parcel), null)
  const round = newRound()
  assert.equal(feedback(round, ['あお', 'いろ', 'あか']).slot, 0)
  assert.equal(feedback(round, ['いろ', 'まる', 'あか']).slot, 1)
  assert.equal(feedback(round, ['いろ', 'あお', 'しかく']).slot, 2)
  const wrong = simulate(round, ['いろ', 'あか', 'あお'])
  assert.equal(wrong.length, 1)
  assert.equal(wrong[0].correct, false)
  assert.notEqual(wrong[0].side, null)
})
