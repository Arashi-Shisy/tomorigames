import type { Piece } from './world'

export const frames = [
  [56, 8, 370, 433], [506, 86, 312, 304], [875, 65, 437, 335], [1335, 103, 414, 279],
  [36, 487, 379, 351], [480, 479, 365, 339], [927, 474, 345, 335], [1334, 527, 405, 280],
]

export const hillSize = 1.55

// Snow sculptures stay round when the field stretches. Use the same sprite
// centre and dimensions for drawing and for the snowball's landing test.
export function structureShape(piece: Piece) {
  const id = piece.kind === 'snowman' ? 0 : piece.kind === 'cave' ? 2 :
    piece.kind === 'hill' && piece.size >= hillSize ? 3 : undefined
  if (id === undefined) return
  const width = (.8 + piece.y / 1400) * (id === 0 ? 105 + piece.size : 85 + piece.size * 25)
  const height = width * frames[id][3] / frames[id][2]
  const base = height * (id === 0 ? .46 : .26)
  return { id, width, height, base, center: base - height * .45 }
}
