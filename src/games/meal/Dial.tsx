import { useRef, useState, type PointerEvent } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play } from '../../sound'
import { displayTime, minute, setMinutes, swipeMinutes } from './timer'

export function minutesLabel(minutes: number) {
  return minutes + (minutes % 10 ? 'ふん' : 'ぷん')
}

export function Dial({ minutes, left, paused }: { minutes: number, left?: number, paused?: boolean }) {
  const ratio = left === undefined ? minutes / 60 : left / (minutes * minute)
  return <div className="meal-dial">
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="84" fill="none" stroke="#f3dbb7" strokeWidth="19"/>
      <circle cx="100" cy="100" r="84" fill="none" stroke="#18b99d" strokeWidth="19"
        transform="rotate(-90 100 100)" pathLength="100" strokeDasharray={ratio * 100 + ' 100'}/>
      {Array.from({ length: 60 }, (_, i) => <path key={i} transform={'rotate(' + i * 6 + ' 100 100)'}
        d={i % 5 ? 'M100 7v3' : 'M100 7v9'} strokeLinecap="round"
        strokeWidth={i % 5 ? 1.3 : 2.8} stroke={i % 5 ? '#fff9ea' : '#673416'}/>)}
    </svg>
    {left === undefined ? <div className="meal-value">
      <b>{minutes}</b>{minutes % 10 ? 'ふん' : 'ぷん'}
    </div> : <div className="meal-time">
      <span>{paused ? 'ひとやすみ' : left ? 'のこり' : 'じかんだよ'}</span>
      <b role="timer" aria-label="のこりじかん">{displayTime(left)}</b>
      <small>{minutesLabel(minutes)} タイマー</small>
    </div>}
  </div>
}

export function Picker({ minutes, select }: { minutes: number, select: (n: number) => void }) {
  const drag = useRef<{ id: number, x: number, y: number, start: number, step: number } | null>(null)
  const [preview, show] = useState<number>()
  const value = preview ?? minutes

  function adjust(n: number) {
    if (drag.current) return
    const next = setMinutes(n)
    if (next !== minutes) play('pat')
    select(next)
  }
  function read(e: PointerEvent) {
    const from = drag.current!
    return swipeMinutes(from.start, e.clientX - from.x, e.clientY - from.y, from.step)
  }
  function release(e: PointerEvent) {
    if (drag.current?.id !== e.pointerId) return
    drag.current = null
    show(undefined)
  }

  return <div className="meal-picker">
    <TapButton className="meal-arrow" aria-label="5ふん へらす" disabled={value === 5}
      onTap={() => adjust(minutes - 5)}><Icon name="next"/></TapButton>
    <div className="meal-swipe" role="slider" aria-label="ごはんの じかん" tabIndex={0}
      aria-valuemin={5} aria-valuemax={60} aria-valuenow={value} aria-valuetext={minutesLabel(value)}
      onKeyDown={e => {
        const next: Record<string, number> = {
          ArrowLeft: minutes - 5, ArrowDown: minutes - 5, ArrowRight: minutes + 5, ArrowUp: minutes + 5, Home: 5, End: 60,
        }
        if (next[e.key] === undefined) return
        e.preventDefault()
        adjust(next[e.key])
      }}
      onPointerDown={e => {
        if (drag.current || !e.isPrimary || e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, start: minutes,
          step: Math.max(38, e.currentTarget.clientWidth / 7) }
      }}
      onPointerMove={e => {
        if (drag.current?.id !== e.pointerId) return
        const next = read(e)
        if (next !== value) play('pat')
        show(next)
      }}
      onPointerUp={e => {
        if (drag.current?.id !== e.pointerId) return
        select(read(e))
        release(e)
      }}
      onLostPointerCapture={release} onPointerCancel={release}>
      <Dial minutes={value}/>
    </div>
    <TapButton className="meal-arrow" aria-label="5ふん ふやす" disabled={value === 60}
      onTap={() => adjust(minutes + 5)}><Icon name="next"/></TapButton>
  </div>
}
