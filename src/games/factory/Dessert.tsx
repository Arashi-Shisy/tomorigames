import { useId, useState } from 'react'
import { names, type Part } from './line'
import sponge from '../../art/factory/sponge.webp'
import donut from '../../art/factory/donut.webp'
import cookie from '../../art/factory/cookie.webp'
import choco from '../../art/factory/choco.webp'
import banana from '../../art/factory/banana.webp'
import berry from '../../art/factory/berry.webp'
import cream from '../../art/factory/cream.webp'
import sprinkles from '../../art/factory/sprinkles.webp'
import candle from '../../art/factory/candle.webp'
import plate from '../../art/factory/plate.webp'
import icing from '../../art/factory/icing.webp'
import waffle from '../../art/factory/waffle.webp'
import pancake from '../../art/factory/pancake.webp'
import macaron from '../../art/factory/macaron.webp'
import ice from '../../art/factory/ice.webp'
import mint from '../../art/factory/mint.webp'
import glaze from '../../art/factory/glaze.webp'
import cherry from '../../art/factory/cherry.webp'
import blueberry from '../../art/factory/blueberry.webp'
import star from '../../art/factory/star.webp'

const pictures = {
  sponge, donut, cookie, cream, choco, banana, berry, sprinkles, candle,
  waffle, pancake, macaron, ice, mint, glaze, cherry, blueberry, star,
}

export function SymbolPicture({ part }: { part: Part }) {
  return <img src={pictures[part]} alt={names[part]} draggable={false}/>
}

// Coordinates are relative to the centre of the current edible surface.
// Thick layers lift the surface. Small toppings can be covered by the next layer.
const layers = {
  sponge: [112, 67, 24, 27], donut: [112, 76, 29, 21], cookie: [110, 67, 27, 15],
  cream: [114, 68, 23, 22], choco: [114, 55, 26, 10], berry: [42, 45, 8, 29],
  banana: [72, 43, 15, 19], sprinkles: [80, 33, 13, 8], candle: [45, 65, 4, 48],
  waffle: [114, 70, 28, 19], pancake: [112, 67, 26, 20], macaron: [99, 74, 28, 38],
  ice: [82, 68, 18, 43], mint: [82, 68, 18, 43], glaze: [114, 55, 26, 10],
  cherry: [40, 43, 8, 31], blueberry: [46, 41, 10, 27], star: [38, 37, 9, 25],
}
const toppings = new Set<Part>(['berry', 'banana', 'candle', 'cherry', 'blueberry', 'star'])
const sauces = new Set<Part>(['choco', 'glaze'])

// Share a row between neighbouring toppings. A new row rests on the one below.
function toppingRow(dish: Part[], start: number) {
  const row: Part[] = []
  let width = 0
  for (const part of dish.slice(start)) {
    if (!toppings.has(part)) break
    width += layers[part][0]
    if (width > 144) break
    row.push(part)
  }
  return row
}

export function Dessert({ dish, wobble = false }: { dish: Part[], wobble?: boolean }) {
  const hole = useId()
  const [failed, setFailed] = useState(false)
  const description = dish.map(part => names[part]).join('、') || 'おさら'
  if (failed) return <span className="factory-fallback">{description}</span>
  let lift = 0
  let top = -34
  const pieces = []
  for (let index = 0; index < dish.length;) {
    const toppings = toppingRow(dish, index)
    const row = toppings.length ? toppings : [dish[index]]
    const next = dish[index + row.length]
    let rise = 0
    for (const [column, part] of row.entries()) {
      if (part === 'candle' && next === 'sponge') continue
      const [width, height, bottom, thickness] = layers[part]
      const x = (column - (row.length - 1) / 2) * 36
      const y = bottom - height - lift + (row.length === 3 && column === 1 ? 5 : 0)
      const onRing = dish[index - 1] === 'donut' && sauces.has(part)
      top = Math.min(top, y)
      rise = Math.max(rise, thickness)
      pieces.push(<g key={index + column} transform={`translate(${x} ${y})`}>
        <image href={part === 'cream' ? icing : pictures[part]} x={-width / 2}
          width={width} height={height} preserveAspectRatio="none" onError={() => setFailed(true)}
          mask={onRing ? 'url(#' + hole + ')' : undefined}/>
      </g>)
    }
    lift += toppings.length && (next === 'cream' || sauces.has(next)) ? 5 : rise
    index += row.length
  }
  const tall = wobble && dish.filter(part => part === 'sponge').length >= 3
  return <svg className="factory-dessert" role="img" aria-label={description}
    viewBox={`-80 ${top - 4} 160 ${50 - top}`} preserveAspectRatio="xMidYMax meet">
    <defs>
      <mask id={hole} maskUnits="userSpaceOnUse" x="-60" y="0" width="120" height="60">
        <rect x="-60" width="120" height="60" fill="white"/>
        <ellipse cy="20" rx="22" ry="8" fill="black"/>
      </mask>
    </defs>
    <image href={plate} x="-77" y="-31" width="154" height="74" preserveAspectRatio="none"/>
    <g className={tall ? 'factory-wobble' : undefined}>{pieces}</g>
  </svg>
}
