export type Maze = { cols: number, rows: number, paths: number[][] }

// The search also gives a route back out of a dead end, for one-step hints.
export function route(maze: Maze, from: number) {
  const queue = [from]
  const previous = new Map<number, number>([[from, -1]])
  const goal = maze.paths.length - 1
  for (const cell of queue) {
    if (cell === goal) break
    for (const next of maze.paths[cell]) {
      if (!previous.has(next)) {
        previous.set(next, cell)
        queue.push(next)
      }
    }
  }
  if (!previous.has(goal)) throw new Error('No path to the maze goal')
  const answer = []
  for (let i = goal; i !== -1; i = previous.get(i)!) answer.push(i)
  return answer.reverse()
}

function growMaze(cols: number, rows: number): Maze {
  const size = cols * rows
  const paths: number[][] = Array.from({ length: size }, () => [])
  const active = [0]
  while (active.length) {
    // Sometimes extend an earlier passage so the main route has real forks.
    const index = Math.random() < .24 ? Math.floor(Math.random() * active.length) : active.length - 1
    const cell = active[index]
    const options = [cell - cols, cell + cols]
    if (cell % cols !== 0) options.push(cell - 1)
    if (cell % cols !== cols - 1) options.push(cell + 1)
    const available = options.filter(n => n > 0 && n < size && !paths[n].length)
    if (!available.length) { active.splice(index, 1); continue }
    const next = available[Math.floor(Math.random() * available.length)]
    paths[cell].push(next)
    paths[next].push(cell)
    active.push(next)
  }
  return { cols, rows, paths }
}

export function makeMaze(advanced: boolean): Maze {
  const cols = advanced ? 11 : 7
  const steps = advanced ? 26 : 16
  const bends = advanced ? 13 : 7
  const forks = advanced ? 4 : 2
  let best: Maze | undefined
  let bestScore = -1
  for (let attempt = 0; attempt < 100; attempt++) {
    const maze = growMaze(cols, 5)
    const way = route(maze, 0)
    let turns = 0
    let choices = 0
    for (let i = 1; i < way.length - 1; i++) {
      const cell = way[i]
      if (cell - way[i - 1] !== way[i + 1] - cell) turns++
      // A one-cell dead end is visible immediately and isn't much of a choice.
      if (maze.paths[cell].some(n => n !== way[i - 1] && n !== way[i + 1] && maze.paths[n].length > 1)) choices++
    }
    const score = Math.min(1, (way.length - 1) / steps) + Math.min(1, turns / bends) + Math.min(1, choices / forks)
    if (score === 3) return maze
    if (score > bestScore) { bestScore = score; best = maze }
  }
  return best!
}

// A fast swipe may cross several cells between two pointer events.
export function walk(maze: Maze, trail: number[], to: number) {
  const { cols, paths } = maze
  const from = trail[trail.length - 1]
  if (to < 0 || to >= paths.length || to === from || from === paths.length - 1) return trail
  const sameRow = Math.floor(from / cols) === Math.floor(to / cols)
  if (!sameRow && from % cols !== to % cols) return trail
  const step = Math.sign(to - from) * (sameRow ? 1 : cols)
  let result = trail
  for (let i = from; i !== to; i += step) {
    if (!paths[i].includes(i + step)) break
    result = result[result.length - 2] === i + step ? result.slice(0, -1) : [...result, i + step]
  }
  return result
}
