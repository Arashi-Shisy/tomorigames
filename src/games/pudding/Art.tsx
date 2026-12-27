import { useId } from 'react'
import customers from '../../art/customers.webp'
import kitchen from '../../art/kitchen.webp'
import flans from '../../art/flans.webp'
import type { Pudding } from './shop'

type Frame = [number, number, number, number]

function Art({ sheet, frame }: { sheet: string, frame: Frame }) {
  const id = useId()
  const [x, y, width, height] = frame
  return <svg className="shop-art" viewBox={frame.join(' ')} aria-hidden="true">
    <clipPath id={id}><rect x={x} y={y} width={width} height={height}/></clipPath>
    <image href={sheet} clipPath={'url(#' + id + ')'}
      width={sheet === flans ? 1254 : 1536} height={sheet === flans ? 1254 : 1024} />
  </svg>
}

const frames: Frame[] = [
  [64, 102, 411, 360], [635, 52, 269, 410], [1100, 72, 356, 390],
  [32, 606, 452, 340], [544, 606, 452, 340], [1050, 645, 451, 232],
]

export function Prop({ index }: { index: number }) {
  return <Art sheet={kitchen} frame={frames[index]} />
}

export function Flan({ dish }: { dish: Pudding }) {
  const inset = (dish.extra ?? 0) * 5
  return <Art sheet={flans} frame={[dish.shape * 313.5 + inset, dish.color * 313.5 + inset, 313.5 - inset*2, 313.5 - inset*2]} />
}

export function Customer({ index, face }: { index: number, face: number }) {
  const center = [277, 766, 1256][face]
  return <Art sheet={customers} frame={index === 0
    ? [center - 218, 27, 436, 304] : [center - 159, 548, 318, 290]} />
}
