import test from 'node:test'
import assert from 'node:assert/strict'
import { round, symptoms } from '../src/games/doctor/round.ts'

test('5人と5症状を別々に並べ、次の一巡の先頭で直前の患者と症状を繰り返さない', () => {
  const ids = [0,1,2,3,4]
  assert.equal(symptoms.length, ids.length)
  const draws = [0,0,0,0,.99,.99,.99,.99]
  const first = round(5, undefined, () => draws.shift())
  assert.deepEqual(first.map(v => v.index), ids)
  assert.deepEqual(first.map(v => v.symptom), [1,2,3,4,0])
  const next = round(5,first[0],() => .99)
  assert.notEqual(next[0].index, first[0].index)
  const again = round(5,first.at(-1),() => .99)
  assert.notEqual(again[0].symptom, first.at(-1).symptom)
  for (const visits of [next,again]) {
    assert.deepEqual(visits.map(v => v.index).sort(),ids)
    assert.deepEqual(visits.map(v => v.symptom).sort(),ids)
  }
})
