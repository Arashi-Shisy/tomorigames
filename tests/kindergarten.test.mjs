import assert from 'node:assert/strict'
import test from 'node:test'
import { addNote, giveFlower, newDay, record, updatePupil, water } from '../src/games/kindergarten/day.ts'

test('毎朝の希望と最初の給食は二人で違い、贈り物は前日と重ならない', t => {
  const random = t.mock.method(Math, 'random', () => 0)
  for (const n of [0, 0.45, 0.999]) {
    random.mock.mockImplementation(() => n)
    const day = newDay('pilot')
    const { purin, muffin } = day.children
    assert.notEqual(purin.wish, muffin.wish)
    assert.notEqual(purin.request, muffin.request)
    assert.notEqual(day.present, 'pilot')
    assert.deepEqual(day.stickers, [])
  }
})

for (const [scene, field] of [['hello', 'here'], ['nap', 'sleeping'], ['lunch', 'fed']]) {
  test(scene + 'は二人がそろうと1枚。もう一度遊んでも重複せず、取り消されない', () => {
    let day = { ...newDay(), scene }
    const act = (id, value) => record(day, { children: updatePupil(day, id, { [field]: value }) })
    day = act('muffin', true)
    day = act('muffin', true)
    assert.deepEqual(day.stickers, [])
    day = act('purin', true)
    assert.deepEqual(day.stickers, [scene])
    day = act('muffin', false)
    assert.deepEqual(day.stickers, [scene])
    day = act('muffin', true)
    assert.deepEqual(day.stickers, [scene])
  })
}

test('咲いた花だけを渡せる。選んだ鉢だけが空き、バッジとシールは残る', () => {
  let day = { ...newDay(), scene: 'garden' }
  day = record(day, { pots: water(day.pots, 0) })
  for (let i = 0; i < 3; i++) {
    assert.equal(giveFlower(day, 1, 'muffin'), day)
    day = record(day, { pots: water(day.pots, 1) })
  }
  assert.deepEqual(water(day.pots, 1), [1, 3, 0])
  const after = giveFlower(day, 1, 'muffin')
  assert.deepEqual(after.pots, [1, 0, 0])
  assert.equal(after.children.muffin.badge, 'pink')
  assert.equal(after.children.purin.badge, undefined)
  assert.deepEqual(after.stickers, ['garden'])
  assert.deepEqual(day.pots, [1, 3, 0])
})

test('好きな遊びから始められる。音は新しい12個を順番に残す', () => {
  const tune = Array.from({ length: 16 }, (_, i) => i % 8).reduce(addNote, [])
  assert.deepEqual(tune, [4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7])
  let day = record({ ...newDay(), scene: 'music' }, { tune })
  assert.deepEqual(day.stickers, [])
  day = record(day, {}, true)
  day = record({ ...day, scene: 'play' }, { bubbles: [0, 1] })
  assert.deepEqual(day.stickers, ['music'])
  day = record(day, { bubbles: [1] }, true)
  day = record({ ...day, scene: 'draw' }, { art: [{ color: 'white', path: 'M20 40L32 63' }] })
  day = record(day, { art: [] })
  assert.deepEqual(day.stickers, ['music', 'play', 'draw'])
  assert.deepEqual(day.tune, tune)
  assert.deepEqual(day.bubbles, [1])
  assert.deepEqual(newDay(day.present).tune, [])
})
