export const duration = 30000
export type Target = { id: number, points: number, until: number, hit: boolean }
export type Round = {
  mode: 'ready' | 'running' | 'paused' | 'done'
  score: number
  best: number
  elapsed: number
  started: number
  next: number
  serial: number
  slots: Map<number, Target>
}
export function fresh(best = 0): Round {
  return { mode: 'ready', score: 0, best, elapsed: 0, started: 0, next: 0, serial: 0, slots: new Map() }
}

export function resume(game: Round, now: number) {
  game.started = now - game.elapsed
  game.mode = 'running'
}

export function advance(game: Round, now: number, capacity: number) {
  if (game.mode !== 'running') return
  game.elapsed = Math.min(duration, now - game.started)
  if (game.elapsed >= duration) {
    game.best = Math.max(game.score, game.best)
    game.mode = 'done'
    game.slots.clear()
    return
  }
  const t = game.elapsed
  for (const [index, target] of game.slots) {
    if (index >= capacity || target.until <= t) game.slots.delete(index)
  }
  if (t < game.next || !capacity) return
  const [interval, count, life] = t < 10000 ? [450, 3, 2200] : t < 20000 ? [280, 5, 1750] : [190, 6, 1450]
  // Keep each target still until it expires, including a short space for the hit animation.
  const open = Array.from({ length: capacity }, (_, i) => i).filter(i => !game.slots.has(i))
  const batch = Math.min(game.serial ? count : 10, Math.ceil(capacity * .84) - game.slots.size)
  for (let i = 0; i < batch; i++) {
    const [index] = open.splice(Math.floor(Math.random() * open.length), 1)
    const id = ++game.serial
    game.slots.set(index, { id, points: id % 7 === 0 ? 30 : 10, until: t + life, hit: false })
  }
  game.next = t + interval
}

export function hit(game: Round, index: number, id: number, now: number) {
  const target = game.slots.get(index)
  const t = now - game.started
  if (game.mode !== 'running' || t >= duration || !target || target.hit || target.id !== id || t >= target.until) return 0
  target.hit = true
  target.until = t + 320
  game.score += target.points
  return target.points
}
