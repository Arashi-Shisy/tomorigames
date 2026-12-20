import { useRef, type ComponentPropsWithoutRef } from 'react'

type Props = Omit<ComponentPropsWithoutRef<'button'>, 'onClick'> & { onTap: () => void }

// After a captured drag Chrome can omit the next synthesized click. Accept a
// touch release inside the button once, retaining native keyboard and mouse clicks.
export function TapButton({ onTap, ...props }: Props) {
  // A button that just appeared under the finger has no matching pointerdown.
  const mouseDown = useRef(false)
  return <button {...props}
    onPointerDown={e => { mouseDown.current = e.pointerType !== 'touch' }}
    onPointerUp={e => {
      if (e.pointerType !== 'touch' || !e.isPrimary || e.currentTarget.disabled) return
      const r = e.currentTarget.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return
      onTap()
    }}
    onClick={e => {
      if (e.detail === 0 || mouseDown.current) onTap()
      mouseDown.current = false
    }}/>
}
