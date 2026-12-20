import { memo } from 'react'
import { place, thorn, type Dressing, type Point, type Tool } from './clinic'

export function Plaster({ pattern }: { pattern: number }) {
  return <span className="dr-plaster" aria-hidden="true"
    style={{ backgroundPosition: (pattern % 3) * 50 + '% ' + Math.floor(pattern / 3) * 100 / 3 + '%' }}/>
}

export function Instrument({ tool, color, pattern }: { tool: Tool, color: number, pattern: number }) {
  return <span aria-hidden="true" className={'dr-instrument dr-' + tool} data-color={color}>
    {tool === 'plaster' && <Plaster pattern={pattern}/>}
  </span>
}

// The parent's mask uses the current pose, so the gauze follows even the ears.
export const Layers = memo(function Layers({ items }: { items: Dressing[] }) {
  return items.map(({ x, y, angle, pattern }, i) => pattern === undefined
    ? <span key={i} className="dr-mask"><span className="dr-strip"
        style={{ top: y + '%', rotate: angle + 'deg' }}/></span>
    : <span key={i} className="dr-stuck" style={{ ...place({ x, y }), rotate: angle + 'deg' }}>
        <Plaster pattern={pattern}/>
      </span>)
})

export function Symptom({ index }: { index: number }) {
  return <svg className="dr-symptom" viewBox="0 0 100 100" aria-hidden="true" fill="none"
    stroke="#e75549" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
    {index === 0 && <path d="M44 70l-2 2 3 2 -1 2 M50 69l-1 2 2 2 -1 3 M56 70l2 2 -3 2 1 2"/>}
    {index === 1 && <path stroke="#3996bc" fill="#b6ecff" strokeWidth=".8"
      d="M56 42q-7 9 0 9q7 0 0-9Z"/>}
    {index === 2 && <path d="M24 79l-6 5m10-3-6 6m9-3-4 4"/>}
    {index === 3 && <path d="M18 18q-4-2-1-5t-1-5m8 6q-4-2-1-5t-1-5M77 14q-4-2-1-5t-1-5m8 15q-4-2-1-5t-1-5"/>}
  </svg>
}

export function Thorn({ at = thorn }: { at?: Point }) {
  return <svg className="dr-thorn" style={place(at)} viewBox="0 0 60 60" aria-hidden="true"
    strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path stroke="white" strokeWidth="7" d="M13 47L42 9 50 17Z"/>
    <path stroke="#622b12" fill="#ac6533" d="M13 47L42 9 50 17Z"/>
    <path stroke="#e64a35" d="M3 36l5 4m13 10 5 5M5 55l4-4"/>
  </svg>
}
