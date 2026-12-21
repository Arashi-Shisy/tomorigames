export const captions = {
  start: 'いただきます！\nいっしょに たべよう',
  ten: 'あと 10ぷんだよ\nおいしく たべよう！',
  five: 'あと 5ふんだよ\nもぐもぐ、いいかんじ！',
  three: 'あと 3ぷんだよ\nよく かんでね',
  one: 'あと 1ぷんだよ\nあわてなくて いいよ',
  zero: 'じかんだよ\nゆっくりで いいよ',
  go: 'いっしょに\nがんばろうね！',
  munch: 'ぼくも もぐもぐ\nいっしょに もぐもぐ！',
  taste: 'ひとくち ずつ\nあじわって みよう',
  cheer: 'ぼくが ずっと\nおうえん してるよ！',
  great: 'ぱくぱく たべて\nえらいね！',
  good: 'もぐもぐ じょうず！\nすごいなあ！',
  smile: 'おいしい おかお\nとっても すてき！',
  happy: 'いっしょの ごはん\nうれしいなあ！',
  what: 'いま なにを\nたべてるの？',
  favorite: 'どれが いちばん\nすき？',
  color: 'どんな いろの\nおかずが あるかな？',
  crunch: 'かむと どんな\nおとが する？',
  thanks: 'ごちそうさま！\nよく がんばったね！',
  bravo: 'すごい すごい！\nはなまる だよ！',
  proud: 'いっしょに たべてくれて\nありがとう！',
} as const
export type Line = keyof typeof captions
const chatter: Line[] = ['go', 'munch', 'taste', 'cheer', 'great', 'good', 'smile', 'happy', 'what', 'favorite', 'color', 'crunch']
export function randomLine(last?: Line): Line {
  const options = chatter.filter(item => item !== last)
  return options[Math.floor(Math.random() * options.length)]
}

export const minute = 60_000
const cues = [[0, 'zero'], [1, 'one'], [3, 'three'], [5, 'five'], [10, 'ten']] as const

// On waking from sleep, use only the most recent milestone.
export function cue(previous: number, left: number): Line | undefined {
  return cues.find(([n]) => previous > n * minute && left <= n * minute)?.[1]
}

export type Timer = { minutes: number } & (
  { mode: 'setup' | 'done' } |
  { mode: 'running', deadline: number } |
  { mode: 'paused', remaining: number }
)

export function remaining(timer: Timer, now: number) {
  if (timer.mode === 'paused') return timer.remaining
  if (timer.mode === 'running') return Math.max(0, Math.min(timer.minutes * minute, timer.deadline - now))
  return timer.mode === 'setup' ? timer.minutes * minute : 0
}

export function toggle(timer: Timer, now: number): Timer {
  const left = remaining(timer, now)
  if (!left) return timer
  return timer.mode === 'running'
    ? { minutes: timer.minutes, mode: 'paused', remaining: left }
    : { minutes: timer.minutes, mode: 'running', deadline: now + left }
}

export function setMinutes(value: number) {
  return Math.min(60, Math.max(5, Math.round(value / 5) * 5))
}

export function swipeMinutes(start: number, dx: number, dy: number, step: number) {
  const distance = Math.abs(dx) > Math.abs(dy) ? dx : -dy
  return setMinutes(start + 5 * Math.round(distance / step))
}

export function displayTime(left: number) {
  const seconds = Math.ceil(left / 1000)
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
}

export function poseAt(elapsed: number) {
  const phase = elapsed % 15_000
  if (elapsed < 15_000) return 'wait'
  if (phase < 1000) return 'bite'
  if (phase < 3000) return 'chew'
  return 'wait'
}
