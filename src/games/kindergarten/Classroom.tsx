import { useRef, useState, type ReactNode, type PointerEvent } from 'react'
import { TapButton } from '../../TapButton'
import type { play } from '../../sound'
import { names, pupils, type Day, type Pupil, type Activity } from './day'

const pictures = import.meta.glob<string>('../../art/kindergarten/*.webp', { eager: true, import: 'default' })
export function Picture({ item, className, alt = '', fallback }: {
  item: string, className?: string, alt?: string, fallback?: string
}) {
  const [failed, setFailed] = useState<string>()
  if (failed === item && fallback) return <span className="kg-fallback">{fallback}</span>
  return <img className={className} alt={alt} draggable={false}
    onError={() => setFailed(item)} style={failed === item ? { visibility: 'hidden' } : undefined}
    src={pictures['../../art/kindergarten/' + item + '.webp']}/>
}

type Reply = { text: string, who?: Pupil | 'both', sound?: Parameters<typeof play>[0], performed?: boolean }
export type Lesson = {
  day: Day
  change: (patch: Partial<Day>, reply?: Reply) => void
  reply?: Reply
  visit: (scene: Activity) => void
}

export function Room({ lesson, hint, children, tools }: {
  lesson: Lesson, hint: string, children: ReactNode, tools: ReactNode
}) {
  return <>
    <div className="kg-hint" role="status" aria-atomic="true">
      <span>{lesson.reply?.text || hint}</span>
    </div>
    <div className="kg-stage">{children}</div>
    <div className="kg-tools">{tools}</div>
  </>
}

export function Pupils({ lesson, onTap, above, overlay, label, active, children }: {
  lesson: Lesson
  onTap: (id: Pupil) => void
  above?: (id: Pupil) => ReactNode
  overlay?: (id: Pupil) => ReactNode
  label?: (id: Pupil) => string
  active?: Pupil | 'both'
  children?: ReactNode
}) {
  const { day, reply } = lesson
  const reacting = active ?? reply?.who
  return <div className={'kg-pair' + (children ? ' kg-sides' : '')}>
    {pupils.map(id => {
      const kid = day.children[id]
      const asleep = day.scene === 'nap' && kid.sleeping
      const happy = reacting === id || reacting === 'both'
      const pose = asleep ? '-nap' : happy ? '-hi' : ''
      return <div key={id} className={'kg-pupil kg-' + id}>
        {above?.(id)}
        <TapButton className="kg-kid" data-pupil={id} aria-label={names[id] + ' ' + (label?.(id) ?? '')}
          onTap={() => onTap(id)}>
          <span className={'kg-person' + (happy && !asleep ? ' kg-cheer' : '')}>
            <Picture item={id + pose} className="kg-portrait"
              fallback={asleep ? 'すやすや' : happy ? 'はーい！' : names[id]}/>
            {kid.badge && !asleep && <Picture className="kg-badge" item={kid.badge}/>}
            {overlay?.(id)}
          </span>
          <span className="kg-name">
            {day.scene === 'hello' && kid.here && <Picture item="blossom" alt="おへんじ できた"/>}
            {names[id]}
          </span>
        </TapButton>
      </div>
    })}
    {children}
  </div>
}

type ToolProps = {
  item: string
  title: string
  selected?: boolean
  onTap: () => void
  onGive?: (id: Pupil) => void
  className?: string
  dragItem?: string
}

// Tapping a tool also works without moving it. Only a release on a pupil hands it over.
export function Tool({ item, title, selected, onTap, onGive, className = '', dragItem }: ToolProps) {
  const start = useRef<{ id: number, x: number, y: number } | null>(null)
  const [ghost, setGhost] = useState<{ x: number, y: number }>()
  const content = <><Picture item={item}/><span>{title}</span></>
  const style = 'kg-tool ' + className
  if (!onGive) return <TapButton className={style} aria-pressed={selected} onTap={onTap}>{content}</TapButton>
  function cancel(e: PointerEvent) {
    if (start.current?.id !== e.pointerId) return
    start.current = null
    setGhost(undefined)
  }
  return <>
    <button className={style + ' kg-carry'} aria-pressed={selected}
      onPointerDown={e => {
        if (e.button !== 0 || !e.isPrimary || start.current) return
        start.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={e => {
        const from = start.current
        if (from?.id === e.pointerId && (ghost || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 9))
          setGhost({ x: e.clientX, y: e.clientY })
      }}
      onLostPointerCapture={cancel} onPointerCancel={cancel}
      onPointerUp={e => {
        const from = start.current
        if (from?.id !== e.pointerId) return
        cancel(e)
        const target = document.elementFromPoint(e.clientX, e.clientY)
        const id = target?.closest<HTMLElement>('[data-pupil]')?.dataset.pupil
        if (id === 'purin' || id === 'muffin') onGive(id)
        else if (!ghost && e.currentTarget.contains(target)) onTap()
      }}
      onClick={e => { if (e.detail === 0) onTap() }}>{content}</button>
    {ghost && <span className="kg-ghost" style={{ left: ghost.x, top: ghost.y }}>
      <Picture item={dragItem ?? item}/>
    </span>}
  </>
}
