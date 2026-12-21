export const size = 10
const colors = ['blue', 'red', 'green', 'yellow'] as const
type Color = typeof colors[number]
type Board = (Color | null)[]
export type Point = { x: number, y: number }
const giftKinds = ['star', 'plane', 'rocket', 'rainbow'] as const
export type Gift = typeof giftKinds[number]
export type Tool = 0 | 1
export type Game = {
  board: Board
  pieces: Piece[]
  score: number
  progress: number
  gift: Gift | null
  nextGift: Gift
  effect: { gift: Gift, until: number } | null
}

function shape(name: string, ...rows: string[]) {
  const cells = rows.flatMap((row, y) => [...row].flatMap((c, x) => c === '#' ? [{ x, y }] : []))
  return { name, cells, width: rows[0].length, height: rows.length }
}

type Shape = ReturnType<typeof shape>
export type Piece = Shape & { color: Color }
const single = shape('ひとつ', '#')
const shapes = [
  shape('よこに ふたつ', '##'), shape('たてに ふたつ', '#', '#'),
  shape('よこに みっつ', '###'), shape('たてに みっつ', '#', '#', '#'),
  shape('よこに よっつ', '####'), shape('たてに よっつ', '#', '#', '#', '#'),
  shape('しかく', '##', '##'),
  shape('ちいさな かど', '#.', '##'), shape('ちいさな かど', '##', '.#'),
  shape('おおきな かど', '..#', '###'), shape('おおきな かど', '#.', '#.', '##'),
  shape('おやま', '.#.', '###'), shape('かいだん', '.##', '##.'),
]

function fits(board: Board, piece: Shape, x: number, y: number) {
  return x >= 0 && y >= 0 && x + piece.width <= size && y + piece.height <= size &&
    piece.cells.every(cell => !board[(y + cell.y) * size + x + cell.x])
}

function hasRoom(board: Board, piece: Shape) {
  return board.some((_, i) => fits(board, piece, i % size, Math.floor(i / size)))
}

function pick<T>(list: readonly T[]) {
  return list[Math.floor(Math.random() * list.length)]
}

function draw(board: Board, other?: Piece): Piece {
  const available = shapes.filter(piece => piece.cells !== other?.cells && hasRoom(board, piece))
  const piece = available.length ? pick(available) : single
  return { ...piece, color: pick(colors.filter(color => color !== other?.color)) }
}

export function fresh(): Game {
  const board: Board = Array(size * size).fill(null)
  const first = draw(board)
  return { board, pieces: [first, draw(board, first)], score: 0, progress: 0, gift: null, nextGift: pick(giftKinds), effect: null }
}

export function openGift(game: Game, now: number): Game {
  if (!game.gift || game.effect) return game
  return { ...game, gift: null, effect: { gift: game.gift, until: now + 15_000 } }
}

export function target(game: Game, tool: Tool, { x, y }: Point) {
  if (x < 0 || y < 0 || x >= size || y >= size) return { cells: [], valid: false }
  const piece = game.pieces[tool]
  const cells = piece.cells.map(cell => (y + cell.y) * size + x + cell.x)
  return { cells, valid: fits(game.board, piece, x, y) }
}

// Find all lines before removing any cells, including the ones shared by two lines.
const lines = Array.from({ length: size }, (_, i) => [
  Array.from({ length: size }, (_, j) => i * size + j),
  Array.from({ length: size }, (_, j) => j * size + i),
]).flat()

export function place(game: Game, tool: Tool, point: Point, now = Date.now()) {
  const { cells, valid } = target(game, tool, point)
  if (!valid) return
  const board = [...game.board]
  cells.forEach(i => board[i] = game.pieces[tool].color)
  const full = lines.filter(line => line.every(i => board[i]))
  const cleared = [...new Set(full.flat())]
  cleared.forEach(i => board[i] = null)

  // Count both lines at an intersection. A delayed timer must not extend the bonus.
  const effect = game.effect && now < game.effect.until ? game.effect : null
  const points = full.length * (effect?.gift === 'star' ? 20 : 10)
  const pieces = [...game.pieces]
  const other = 1 - tool
  if (!hasRoom(board, pieces[other])) pieces[other] = draw(board)
  pieces[tool] = draw(board, pieces[other])
  const progress = (game.progress + 1) % 5
  const next = { ...game, board, pieces, progress, effect, score: game.score + points }
  if (!game.gift && progress === 0) {
    next.gift = game.nextGift
    next.nextGift = pick(giftKinds.filter(kind => kind !== game.nextGift))
  }
  return { game: next, cleared, lineCount: full.length, points }
}
