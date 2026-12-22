import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, fresh, hit, resume } from '../src/games/shoot/round.ts'

test('各的は1回だけ加点し、終了時刻と期限切れの入力は数えない', () => {
  const game = fresh()
  resume(game, 100)
  advance(game, 100, 50)
  assert.equal(game.slots.size, 10)
  const entries = [...game.slots]
  const [index, target] = entries[0]
  assert.equal(hit(game, index, target.id, 200), 10)
  assert.equal(hit(game, index, target.id, 200), 0)
  assert.equal(hit(game, entries[6][0], entries[6][1].id, 200), 30)
  assert.equal(hit(game, entries[1][0], entries[1][1].id, 2300), 0)
  advance(game, 30000, 50)
  const [last, disc] = [...game.slots][0]
  assert.equal(hit(game, last, disc.id, 30100), 0)
  advance(game, 30100, 50)
  assert.equal(game.mode, 'done')
  assert.equal(game.best, 40)
  assert.equal(fresh(game.best).score, 0)
})

test('後半ほど出現数が増え、再開で残り時間を引き継ぐ', () => {
  const game = fresh()
  resume(game, 0)
  const counts = []
  for (let t = 0; t <= 25000; t += 50) {
    advance(game, t, 60)
    if (t % 10000 === 5000) counts.push(game.slots.size)
  }
  assert.ok(counts[0] < counts[1] && counts[1] < counts[2])
  game.mode = 'paused'
  advance(game, 50000, 60)
  resume(game, 60000)
  advance(game, 61000, 12)
  assert.equal(game.elapsed, 26000)
  assert.ok([...game.slots.keys()].every(i => i < 12))
})
