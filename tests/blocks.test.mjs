import assert from 'node:assert/strict'
import test from 'node:test'
import { fresh, place, size, target } from '../src/games/blocks/game.ts'

const domino = {
  name: 'よこに ふたつ', width: 2, height: 1, color: 'red',
  cells: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
}

test('10×10の空の盤から始まる', () => {
  assert.equal(size, 10)
  assert.deepEqual(fresh().board, Array(100).fill(null))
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
  assert.equal(result.game.board[size + 1], 'yellow')
  assert.equal(result.game.board.filter(Boolean).length, 1)
  assert.equal(game.board.filter(Boolean).length, 2 * size - 2)
})

test('5手で星を受け取り、空振りでは失わず、端では隣の行に回り込まない', () => {
  let game = fresh()
  for (let i = 0; i < 5; i++) {
    assert.equal(game.star, false)
    game.pieces[0] = domino
    game = place(game, 0, { x: 0, y: i * 2 }).game
  }
  assert.equal(game.star, true)
  assert.equal(place(game, 'star', { x: size - 1, y: size - 1 }), undefined)
  game.board[size - 1] = 'blue'
  const result = place(game, 'star', { x: 0, y: 0 })
  assert.deepEqual(result.cleared, [0, 1])
  assert.equal(result.game.board[size - 1], 'blue')
  assert.equal(result.game.star, false)
  assert.equal(result.game.pieces, game.pieces)
})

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
