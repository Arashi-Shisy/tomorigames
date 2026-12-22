import { useRef, useState, type PointerEvent } from 'react'
import type { Part } from './line'

export type Source = Part | number
type Gesture = { source: Source, id: number, x: number, y: number, moved: boolean }

function destination(event: PointerEvent) {
  return document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-station]')?.dataset.station
}

export function useDrag(tap: (source: Source) => void, drop: (source: Source, slot: number) => void) {
  const gesture = useRef<Gesture | null>(null)
  const [ghost, setGhost] = useState<{ source: Source, x: number, y: number, over?: string } | null>(null)

  function clear() {
    gesture.current = null
    setGhost(null)
  }

  function controls(source: Source) {
    return {
      onClick: (event: React.MouseEvent) => {
        if (event.detail === 0 && !gesture.current) tap(source)
      },
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
        if (gesture.current || !event.isPrimary || event.button !== 0 || event.currentTarget.disabled) return
        event.currentTarget.setPointerCapture(event.pointerId)
        gesture.current = { source, id: event.pointerId, x: event.clientX, y: event.clientY, moved: false }
      },
      onPointerMove: (event: PointerEvent) => {
        const g = gesture.current
        if (!g || event.pointerId !== g.id) return
        const { clientX: x, clientY: y } = event
        if (!g.moved && Math.hypot(x - g.x, y - g.y) < 10) return
        g.moved = true
        setGhost({ source, x, y, over: destination(event) })
      },
      onPointerUp: (event: PointerEvent) => {
        const g = gesture.current
        if (!g || g.id !== event.pointerId) return
        const target = destination(event)
        clear()
        if (!g.moved) tap(source)
        else if (target !== undefined) drop(source, Number(target))
      },
      onLostPointerCapture: (event: PointerEvent) => {
        if (event.pointerId === gesture.current?.id) clear()
      },
      onPointerCancel: (event: PointerEvent) => {
        if (event.pointerId === gesture.current?.id) clear()
      },
    }
  }

  return { controls, ghost, clear }
}
