import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { kinds, nextQuestion, pictures, words } from '../src/games/study/questions.ts'
import { makeMaze, route, walk } from '../src/games/study/maze.ts'

test('いろいろは7種類を一巡し、次の一巡との境目でも同じジャンルを続けない', () => {
  let course = nextQuestion()
  assert.equal(course.mode, 'mix')
  assert.equal(course.advanced, false)
  assert.equal(kinds.length, 7)
  for (let round = 0; round < 20; round++) {
    const seen = new Set()
    for (const _ of kinds) {
      const kind = course.question.kind
      seen.add(kind)
      const before = structuredClone(course)
      const next = nextQuestion(course)
      assert.deepEqual(course, before)
      assert.notEqual(next.question.kind, kind)
      course = next
    }
    assert.deepEqual(seen, new Set(kinds))
  }
})

test('しゅうちゅうではジャンルと難易度を保ち、三択の正解は一つだけ', () => {
  let course = nextQuestion()
  for (const advanced of [false, true]) {
    for (const kind of kinds) {
      course = nextQuestion(course, kind, advanced)
      for (let n = 0; n < 50; n++) {
        const q = course.question
        assert.equal(q.kind, kind)
        assert.equal(course.advanced, advanced)
        if ('options' in q) {
          assert.equal(q.options.length, 3)
          assert.equal(new Set(q.options).size, 3)
          assert.ok(q.options.includes(q.answer))
        }
        if ('a' in q) {
          const total = kind === 'add' ? q.a + q.b : q.a
          assert.ok(advanced ? total >= 6 && total <= 10 : total >= 1 && total <= 5)
          assert.ok(q.a > 0 && (kind === 'count' ? q.b === 0 : q.b > 0))
          assert.equal(+q.answer, kind === 'subtract' ? q.a - q.b : total)
          assert.ok(q.options.every(v => +v >= 0 && +v <= (advanced ? 10 : 5)))
        } else if (kind === 'pattern') {
          assert.equal(q.period, advanced ? 3 : 2)
          const unit = q.sequence.slice(0, q.period)
          assert.ok(new Set(unit).size >= 2)
          for (const [i, item] of [...q.sequence, q.answer].entries()) {
            assert.equal(item, unit[i % unit.length])
          }
        } else if (kind === 'letter') {
          if (!advanced) assert.equal(q.gap, 0)
          assert.equal(q.answer, words[q.picture][q.gap])
        }
        course = nextQuestion(course)
      }
    }
  }
})

test('ひらがなとことばでは難易度ごとの全単語を重複なく練習できる', () => {
  assert.equal(new Set(Object.values(words)).size, 40)
  let course
  for (const advanced of [false, true]) {
    const pool = pictures.filter(key => advanced ? [3, 4].includes(words[key].length) : words[key].length === 2)
    const seen = new Set()
    for (let i = 0; i < pool.length; i++) {
      course = nextQuestion(course, i % 2 ? 'letter' : 'trace', advanced)
      seen.add(course.question.picture)
    }
    assert.deepEqual(seen, new Set(pool))
  }
})

test('全単語の絵と音声、数え方と問題文の音声を同梱している', () => {
  const present = path => existsSync(new URL('../src/' + path, import.meta.url))
  for (const name of pictures) {
    assert.ok(present('art/study/' + name + '.webp') || present('art/kindergarten/' + name + '.webp'), name)
  }
  const counts = Array.from({ length: 10 }, (_, i) => 'n' + (i + 1))
  for (const name of [...pictures, ...kinds, ...counts, 'zero']) {
    assert.ok(present('games/study/voice/' + name + '.mp3'), name)
  }
})

test('迷路は曲がり角と長い脇道を持ち、ちょうせんではさらに増える', t => {
  let seed = 96
  t.mock.method(Math, 'random', () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  })
  for (const advanced of [false, true]) {
    for (let n = 0; n < 30; n++) {
      const maze = makeMaze(advanced)
      const way = route(maze, 0)
      const turns = way.slice(1, -1).filter((cell, i) => way[i] + way[i + 2] !== 2 * cell)
      const forks = way.slice(1, -1).filter(cell =>
        maze.paths[cell].some(side => !way.includes(side) && maze.paths[side].length >= 2))
      assert.ok(way.length - 1 >= (advanced ? 26 : 16))
      assert.ok(turns.length >= (advanced ? 13 : 7))
      assert.ok(forks.length >= (advanced ? 4 : 2))
    }
  }
})

test('迷路はすべてのマスからヒントの方向に進めばゴールできる', () => {
  for (const advanced of [false, true]) {
    for (let n = 0; n < 20; n++) {
      const maze = makeMaze(advanced)
      const { cols, rows, paths } = maze
      assert.deepEqual([cols, rows], advanced ? [11, 5] : [7, 5])
      for (const [i, links] of paths.entries()) {
        for (const j of links) {
          assert.ok(paths[j].includes(i))
          const dx = Math.abs(i % cols - j % cols)
          const dy = Math.abs(Math.floor(i / cols) - Math.floor(j / cols))
          assert.equal(dx + dy, 1)
        }
        const way = route(maze, i)
        assert.equal(way[0], i)
        assert.equal(way.at(-1), paths.length - 1)
        assert.deepEqual(way.slice(1).reduce((trail, cell) => walk(maze, trail, cell), [i]), way)
      }
    }
  }
})

test('速いスワイプも壁で止まり、戻ると足跡が消える', () => {
  const maze = { cols: 4, rows: 2, paths: [[1], [0, 2, 5], [1], [7], [5], [1, 4, 6], [5, 7], [3, 6]] }
  const start = [0]
  assert.equal(walk(maze, start, 4), start)
  assert.equal(walk(maze, start, 5), start)
  const trail = walk(maze, start, 3)
  assert.deepEqual(trail, [0, 1, 2])
  assert.deepEqual(walk(maze, trail, route(maze, 2)[1]), [0, 1])
  assert.deepEqual(walk(maze, trail, 0), start)
  assert.deepEqual(walk(maze, [0, 1, 5], 7), [0, 1, 5, 6, 7])
})
