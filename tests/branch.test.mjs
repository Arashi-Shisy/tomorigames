import test from 'node:test'
import assert from 'node:assert/strict'
import { answer, decision, nextGuest, service } from '../src/games/restaurant/branch.ts'

test('うさぎならにんじん、それ以外の2人にはバナナを運ぶ', () => {
  let game = service()
  for (const food of ['carrot', 'banana', 'banana']) {
    assert.equal(nextGuest(game), game)
    const yes = food === 'carrot'
    assert.equal(answer(game, !yes), game)
    const done = answer(game, yes)
    assert.equal(done.served, food)
    assert.equal(answer(done, yes), done)
    game = nextGuest(done)
  }
  assert.equal(game.round, 1)
})

test('しるしの問題は同じ動物でも配り分ける', () => {
  let game = service(1)
  assert.equal(new Set(game.guests.map(g => g.animal)).size, 1)
  const dishes = new Set()
  for (const guest of game.guests) {
    const done = answer(game, guest.badge === game.badge)
    assert.ok(done.served)
    dishes.add(done.served)
    game = nextGuest(done)
  }
  assert.equal(dishes.size, 2)
})

test('二段階では最初の条件が違うときだけしるしを調べ、全ての出口を使う', () => {
  for (let round = 2; round < 32; round += 3) {
    let game = service(round)
    const dishes = new Set()
    const menu = game.menu
    for (const guest of game.guests) {
      const matches = game.animal === guest.animal
      assert.equal(decision(game).byBadge, false)
      let done = answer(game, matches)
      if (!matches) {
        assert.equal(done.served, undefined)
        assert.equal(decision(done).byBadge, true)
        assert.equal(nextGuest(done), done)
        const same = guest.badge === done.badge
        assert.equal(answer(done, !same), done)
        done = answer(done, same)
        assert.equal(done.served, menu[same ? 1 : 2])
      } else assert.equal(done.served, menu[0])
      dishes.add(done.served)
      game = nextGuest(done)
    }
    assert.deepEqual(dishes, new Set(menu))
    assert.equal(game.round, round + 1)
  }
})
