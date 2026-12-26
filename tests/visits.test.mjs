import test from 'node:test'
import assert from 'node:assert/strict'
import { initial } from '../src/room/model.ts'
import { advanceVisit, startIdleVisit, startVisit } from '../src/room/visits.ts'

const furniture = { left: 'sofa', right: 'plant', backB: 'bench', frontC: 'futon' }

test('家具がない部屋では誰も家具を使いに行かない', () => {
  assert.deepEqual(startIdleVisit({}, initial.furniture), {})
})

test('3人が異なる家具を使い、ひとりが移動しても残りの利用時間を維持する', () => {
  const first = startVisit({}, 'tomori', 'left', furniture, true)
  const second = startVisit(first, 'purin', 'backB', furniture, true)
  const all = startVisit(second, 'muffin', 'frontC', furniture, true)
  assert.equal(all.tomori, first.tomori)
  assert.equal(all.purin, second.purin)
  assert.equal(startVisit(all, 'purin', 'left', furniture, false), all)
  const moved = startVisit(all, 'purin', 'right', furniture, false)
  assert.equal(moved.purin.phase, 'walk')
  assert.equal(advanceVisit(moved, 'purin', all.purin, false, false), moved)
  assert.equal(moved.tomori, first.tomori)
  assert.equal(moved.muffin, all.muffin)
  const removed = advanceVisit(moved, 'tomori', moved.tomori, false, true)
  assert.equal(removed.tomori, undefined)
  assert.equal(removed.muffin, all.muffin)
  assert.equal(removed.purin, moved.purin)
})

test('自動移動では歩いている子の行き先も予約し、空きがなくなったら待つ', () => {
  const first = startVisit({}, 'tomori', 'left', furniture, false)
  assert.equal(startIdleVisit(first, { left: 'sofa' }), first)
  const all = startIdleVisit(startIdleVisit(first, furniture), furniture)
  assert.equal(new Set(Object.values(all).map(v => v.slot)).size, 3)
  assert.equal(startIdleVisit(all, furniture), all)
  const using = advanceVisit(all, 'tomori', first.tomori, false, false)
  assert.equal(using.tomori.phase, 'use')
  const leaving = advanceVisit(using, 'tomori', using.tomori, false, false)
  assert.equal(leaving.tomori.phase, 'return')
  const done = advanceVisit(leaving, 'tomori', leaving.tomori, false, false)
  assert.equal(done.tomori, undefined)
  assert.equal(done.purin, all.purin)
  assert.equal(done.muffin, all.muffin)
})
