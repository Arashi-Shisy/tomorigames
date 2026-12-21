import { useEffect, useState } from 'react'
import { clamp, colors, cupCenters, type Cup, type Liquid, type Point, type Transfer } from './bath'

function Glass({ id, amount, color, at, tilt, selected }: {
  id: Cup, amount: number, color: number, at: Point, tilt: number, selected: boolean
}) {
  const edge = id === 0 ? '#d63972' : '#bd6b13'
  const trim = id === 0 ? '#ff99bc' : '#ffcc43'
  const vessel = 'M-51-47L-43 43C-42 68 42 68 43 43L51-47Z'
  const height = 49 - 94 * amount
  return <g transform={'translate(' + at.x + ' ' + at.y + ') scale(' + (id ? -1 : 1) + ' 1) rotate(' + tilt + ')'}
    strokeLinejoin="round" strokeLinecap="round">
    {selected && <ellipse rx="78" ry="70" fill="#fff9a8" stroke="#ffb214" strokeWidth="5"/>}
    <path d="M-45-28C-96-46-96 40-42 28" fill="none" stroke={edge} strokeWidth="19"/>
    <path d="M-45-28C-96-46-96 40-42 28" fill="none" stroke={trim} strokeWidth="12"/>
    <path d={vessel} fill="#fff" fillOpacity=".65" stroke={edge} strokeWidth="5"/>
    <clipPath id={'glass-' + id}><path d={vessel}/></clipPath>
    {amount > 0 && <g clipPath={'url(#glass-' + id + ')'}>
      <g transform={'rotate(' + -tilt + ')'}>
        <rect x="-95" width="190" y={height} height="150" fill={colors[color]}/>
        <ellipse cy={height} rx="68" ry="9" stroke="white" strokeWidth="2" fill="#fff" fillOpacity=".39"/>
      </g>
    </g>}
    <path d={vessel} fill="none" stroke={edge} strokeWidth="4"/>
    <path d="M-51-47C-51-66 50-64 63-46Q53-46 44-42C15-33-51-34-51-47Z"
      fill="#ffffffa8" stroke={edge} strokeWidth="4"/>
    <path d="M-38-49Q-20-59 38-52M-32-22L-30 14M-29 28L-28 32" stroke="white" strokeWidth="7" fill="none"/>
    <path d="M18-19H36M25-2H35M18 15H34M23 32H33" stroke={edge} strokeWidth="5"/>
  </g>
}

export function Cups({ liquids, selected, drag, pour, level }: {
  liquids: Liquid[], selected: Cup | null, drag?: { id: Cup, at: Point }, pour?: Transfer, level: number
}) {
  const [frame, setFrame] = useState<{ pour: Transfer, t: number }>()
  useEffect(() => {
    if (!pour || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const transfer = pour
    const start = performance.now()
    let request = 0
    function draw(now: number) {
      const t = (now - start) / 850
      if (t < 1) {
        setFrame({ pour: transfer, t })
        request = requestAnimationFrame(draw)
      } else setFrame(undefined)
    }
    draw(start)
    return () => cancelAnimationFrame(request)
  }, [pour])

  const active = pour && frame?.pour === pour && !drag
  const t = active ? frame.t : 1
  const progress = clamp((t - .24) / .5, 0, 1)
  const lift = Math.sin(Math.PI / 2 * Math.min(t / .28, 1, (1 - t) / .26))
  const moving = drag?.id ?? (active ? pour.from : selected)
  const scoop = pour?.to === 'scoop'
  const toCup = typeof pour?.to === 'number'
  const end = typeof pour?.to === 'number' ? cupCenters[pour.to] :
    { x: clamp(pour?.release?.x ?? 515, 169, 552), y: level + 20 }
  const dir = moving === 1 ? -1 : 1
  const tilt = scoop ? 30 * lift : toCup ? 66 * lift : -dir * 68 * lift
  const spout = toCup ? dir : -1

  return <>
    {active && !scoop && progress > 0 && progress < 1 &&
      <g fill="none" strokeLinecap="round">
        <path d={`M${end.x - 10 * spout} ${end.y - 144} q${20 * spout} 8 ${10 * spout} ${toCup ? 157 : 144}`}
          stroke={colors[pour.before[pour.from].color]} strokeWidth={13 + Math.sin(t * 47) * 2}/>
        <path d={`M${end.x - 4 * spout} ${end.y - 140}q${11 * spout} 8 ${8 * spout} 80`}
          stroke="white" strokeOpacity=".73" strokeWidth="3"/>
        <ellipse cx={end.x} cy={end.y} rx={18 + t * 13} ry="6" stroke="white" strokeWidth="4"/>
      </g>}
    {((moving === 0 ? [1, 0] : [0, 1]) as Cup[]).map(id => {
      const liquid = liquids[id]
      const amount = active ? pour.before[id].amount * (1 - progress) + pour.after[id].amount * progress : liquid.amount
      const home = cupCenters[id]
      let at = home
      if (drag?.id === id) at = drag.at
      else if (active && moving === id) {
        const x = scoop ? end.x : end.x - 84 * spout
        const y = scoop ? end.y : end.y - 177
        const origin = t < .28 && pour.release ? pour.release : home
        at = { x: origin.x + lift * (x - origin.x), y: origin.y + lift * (y - origin.y) }
      } else if (selected === id) at = { x: home.x, y: home.y - 13 }
      return <Glass key={id} id={id} amount={amount} color={liquid.color}
        at={at} selected={selected === id && !drag} tilt={active && moving === id ? tilt : 0}/>
    })}
  </>
}
