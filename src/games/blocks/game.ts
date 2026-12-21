export const size = 10
const colors = ['blue', 'red', 'green', 'yellow'] as const
type Color = typeof colors[number]
type Board = (Color | null)[]
export type Point = { x: number, y: number }
export type Tool = 0 | 1 | 'star'
export type Game = { board: Board, pieces: Piece[], progress: number, star: boolean }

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
  return { board, pieces: [first, draw(board, first)], progress: 0, star: false }
}

export function target(game: Game, tool: Tool, { x, y }: Point) {
  if (x < 0 || y < 0 || x >= size || y >= size) return { cells: [], valid: false }
  if (tool === 'star') {
    const cells: number[] = []
    for (let row = Math.max(0, y - 1); row <= Math.min(size - 1, y + 1); row++) {
      for (let col = Math.max(0, x - 1); col <= Math.min(size - 1, x + 1); col++) {
        cells.push(row * size + col)
      }
    }
    return { cells, valid: game.star && cells.some(i => game.board[i]) }
  }
  const piece = game.pieces[tool]
  const cells = piece.cells.map(cell => (y + cell.y) * size + x + cell.x)
  return { cells, valid: fits(game.board, piece, x, y) }
}

// Find all lines before removing any cells, including the ones shared by two lines.
const lines = Array.from({ length: size }, (_, i) => [
  Array.from({ length: size }, (_, j) => i * size + j),
  Array.from({ length: size }, (_, j) => j * size + i),
]).flat()

export function place(game: Game, tool: Tool, point: Point) {
  const { cells, valid } = target(game, tool, point)
  if (!valid) return
  const board = [...game.board]
  if (tool === 'star') {
    const cleared = cells.filter(i => board[i])
    cleared.forEach(i => board[i] = null)
    return { game: { ...game, board, star: false }, cleared }
  }

  cells.forEach(i => board[i] = game.pieces[tool].color)
  const cleared = [...new Set(lines.filter(line => line.every(i => board[i])).flat())]
  cleared.forEach(i => board[i] = null)

  const pieces = [...game.pieces]
  const other = 1 - tool
  if (!hasRoom(board, pieces[other])) pieces[other] = draw(board)
  pieces[tool] = draw(board, pieces[other])
  const progress = (game.progress + 1) % 5
  return { game: { board, pieces, progress, star: game.star || progress === 0 }, cleared }
}
