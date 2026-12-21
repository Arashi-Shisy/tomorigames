import assert from 'node:assert/strict'
import test from 'node:test'
import { fresh, openGift, place, size, target } from '../src/games/blocks/game.ts'

const domino = {
  name: 'よこに ふたつ', width: 2, height: 1, color: 'red',
  cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
}

test('10×10の空の盤から始まる', () => {
  assert.equal(size, 10)
  assert.deepEqual(fresh().board, Array(100).fill(null))
  assert.equal(fresh().score, 0)
})

test('左右の端をまたぐ配置や重ね置きで盤や手持ちを変えない', () => {
  const game = fresh()
  game.pieces[0] = domino
  game.board[2] = 'green'
  const before = structuredClone(game)
  for (const x of [-1, 1, size - 1]) assert.equal(place(game, 0, { x, y: 0 }), undefined)
  assert.deepEqual(game, before)
})

test('縦と横を同時に消し、交点は一度だけ数えて無関係なマスは残す', () => {
  const game = fresh()
  game.pieces[0] = domino
  game.board.fill('green', 2, size)
  for (let i = 1; i < size; i++) game.board[i * size] = 'blue'
  game.board[size + 1] = 'yellow'
  const result = place(game, 0, { x: 0, y: 0 })
  assert.equal(result.cleared.length, 2 * size - 1)
  assert.equal(result.lineCount, 2)
  assert.equal(result.points, 20)
  assert.equal(result.game.score, 20)
  const bonus = openGift({ ...game, score: 30, gift: 'star' }, 100)
  const cross = place(bonus, 0, { x: 0, y: 0 }, 101)
  assert.equal(cross.points, 40)
  assert.equal(cross.game.score, 70)
  assert.equal(result.game.board[size + 1], 'yellow')
  assert.equal(result.game.board.filter(Boolean).length, 1)
  assert.equal(game.board.filter(Boolean).length, 2 * size - 2)
})

function fiveMoves(game) {
  for (let i = 0; i < 5; i++) {
    game.pieces[0] = domino
    game = place(game, 0, { x: 0, y: i * 2 }, 1500).game
  }
  return game
}

test('5手ごとにランダムに選び、直前の種類を避けて持っている間は上書きしない', t => {
  const random = t.mock.method(Math, 'random', () => 0.99)
  let game = fresh()
  random.mock.mockImplementation(() => 0)
  for (const gift of ['rainbow', 'star', 'plane', 'star']) {
    assert.equal(game.gift, null)
    game = fiveMoves(game)
    assert.equal(game.gift, gift)
    const held = fiveMoves({ ...game, board: fresh().board })
    assert.equal(held.gift, gift)
    assert.equal(held.nextGift, game.nextGift)
    game = { ...openGift(game, 0), board: fresh().board, effect: null }
  }
})

test('演出中に届いた次のプレゼントは前の演出が終わるまで待つ', () => {
  const game = openGift(fiveMoves(fresh()), 1000)
  const next = fiveMoves({ ...game, board: fresh().board })
  assert.equal(next.gift, game.nextGift)
  assert.notEqual(next.gift, game.effect.gift)
  assert.equal(next.score, 0)
  assert.equal(openGift(next, 2000), next)
  assert.deepEqual(next.effect, { gift: game.effect.gift, until: 16000 })
})

for (const gift of ['star', 'plane', 'rocket', 'rainbow']) {
  test(gift + ' は盤と手持ちを変えず、演出中も自分でそろえた列だけ消せる', () => {
    const game = { ...fresh(), gift }
    game.pieces[0] = domino
    game.board.fill('green', 2, size)
    game.board[12] = 'blue'
    const before = structuredClone(game)
    const opened = openGift(game, 123)
    assert.deepEqual(opened, { ...before, gift: null, effect: { gift, until: 15123 } })
    assert.deepEqual(game, before)
    const result = place(opened, 0, { x: 0, y: 0 }, 15122)
    assert.equal(result.cleared.length, size)
    assert.equal(result.game.score, gift === 'star' ? 20 : 10)
    assert.equal(result.game.board[12], 'blue')
    assert.equal(result.game.effect, opened.effect)
    const expired = place(opened, 0, { x: 0, y: 0 }, 15123)
    assert.equal(expired.game.score, 10)
    assert.equal(expired.game.effect, null)
  })
}

test('隣り合う空きがなくなっても、どちらの形でも続けられる', () => {
  const game = fresh()
  game.pieces[0] = domino
  game.board = game.board.map((_, i) => (i + Math.floor(i / size)) % 2 ? 'blue' : null)
  game.board[1] = null
  const result = place(game, 0, { x: 0, y: 0 })
  for (const tool of [0, 1]) {
    assert.equal(target(result.game, tool, { x: 2, y: 0 }).valid, true)
  }
})
