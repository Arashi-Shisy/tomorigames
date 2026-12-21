import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { captions, cue, displayTime, minute, poseAt, randomLine, remaining, setMinutes, swipeMinutes, toggle } from '../src/games/meal/timer.ts'

test('5分刻みのスワイプは向きと移動量で決まり、5〜60分に収まる', () => {
  assert.equal(swipeMinutes(20, 51, 0, 50), 25)
  assert.equal(swipeMinutes(20, 0, 51, 50), 15)
  assert.equal(swipeMinutes(20, -20, -99, 50), 30)
  assert.equal(swipeMinutes(20, 1, 4, 50), 20)
  assert.equal(setMinutes(0), 5)
  assert.equal(setMinutes(73), 60)
})

test('終了時刻からの逆算で一時停止と再開を行い、最後の1秒まで残り時間を示す', () => {
  const run = toggle({ mode: 'setup', minutes: 20 }, 500)
  assert.equal(displayTime(remaining(run, 500)), '20:00')
  const pause = toggle(run, 15500)
  assert.equal(displayTime(remaining(pause, 5 * minute)), '19:45')
  const resumed = toggle(pause, 5 * minute)
  assert.equal(displayTime(remaining(resumed, 5 * minute)), '19:45')
  assert.equal(displayTime(remaining(resumed, resumed.deadline - 1)), '00:01')
  assert.equal(displayTime(remaining(resumed, resumed.deadline + 500)), '00:00')
  assert.equal(toggle(resumed, resumed.deadline), resumed)
})

test('声かけは各節目をまたいだときだけ。複数またいでも最後の一つだけ', () => {
  for (const [n, id] of [[10, 'ten'], [5, 'five'], [3, 'three'], [1, 'one'], [0, 'zero']]) {
    const at = n * minute
    assert.equal(cue(at + 1, at), id)
    assert.equal(cue(at, Math.max(0, at - 250)), undefined)
  }
  assert.equal(cue(15 * minute, 150000), 'three')
  assert.equal(cue(5 * minute, 0), 'zero')
})

test('15秒ごとにスプーンを運んで、かんで、元に戻る', () => {
  for (const start of [15000, 30000, 45000]) {
    assert.equal(poseAt(start - 1), 'wait')
    assert.equal(poseAt(start), 'bite')
    assert.equal(poseAt(start + 1000), 'chew')
    assert.equal(poseAt(start + 3000), 'wait')
  }
})

test('全セリフに音声があり、タッチの返事が連続で同じにならない', () => {
  for (const id of Object.keys(captions)) {
    const url = new URL('../src/games/meal/voice/' + id + '.mp3', import.meta.url)
    assert.ok(statSync(url).size > 0)
    assert.notEqual(randomLine(id), id)
  }
})
