import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { TapButton } from '../../TapButton'
import { Icon } from '../../Icon'
import { play } from '../../sound'
import { SnowWorld, limit, tools, type Point } from './world'
import { drawField, sheet } from './render'
import './snow.css'

// Keep this tab's snow when visiting the cover. No tracking or persistent storage.
let snow = new SnowWorld()

function Cloud() {
  return <svg className="cloud" viewBox="0 0 180 152" preserveAspectRatio="none" aria-hidden="true">
    <path d="M38 18Q60 -5 90 10Q118 -4 140 18Q173 18 171 54Q185 75 172 98Q177 132 144 134Q121 154 91 143Q63 155 39 135Q6 132 9 101Q-5 76 9 54Q6 23 38 18Z"
      strokeWidth="4" strokeLinejoin="round"/>
  </svg>
}

export function SnowPlay() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const active = useRef<number | null>(null)
  const cursor = useRef<Point | undefined>(undefined)
  const wake = useRef(() => {})
  const [mode, setMode] = useState(snow.mode)
  const [message, setMessage] = useState(snow.message)
  const [joy, setJoy] = useState(false)
  const [canUndo, setCanUndo] = useState(false)
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    const surface = canvas.current!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let timer = 0
    function draw(now:number) {
      frame = 0
      snow.fieldAspect = (surface.width / 1000) / (surface.height / 600)
      const nextFade = snow.tick(now,motion.matches)
      drawField(surface,snow,now,motion.matches,cursor.current)
      setMessage(snow.message)
      setCanUndo(snow.history.length > 0)
      const happy = now-snow.joy < 1800
      setJoy(happy)
      if (happy || snow.terrain.settling || snow.flights.length || snow.particles.length || nextFade <= 0) request()
      else if (Number.isFinite(nextFade)) timer = window.setTimeout(request, nextFade)
    }
    function request() {
      window.clearTimeout(timer)
      if (!frame) frame = requestAnimationFrame(draw)
    }
    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      surface.width = Math.round(surface.clientWidth*dpr)
      surface.height = Math.round(surface.clientHeight*dpr)
      request()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(surface)
    const failed = () => setBroken(true)
    sheet.addEventListener('load',request)
    sheet.addEventListener('error',failed)
    if (sheet.complete && !sheet.naturalWidth) failed()
    motion.addEventListener('change',request)
    wake.current = request
    resize()
    return () => {
      observer.disconnect()
      sheet.removeEventListener('load',request)
      sheet.removeEventListener('error',failed)
      motion.removeEventListener('change',request)
      snow.cancel()
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [])

  function point(e:PointerEvent<HTMLCanvasElement>) {
    const bounds = e.currentTarget.getBoundingClientRect()
    const x = limit(1000*(e.clientX-bounds.left)/bounds.width, 9, 991)
    const y = limit(600*(e.clientY-bounds.top)/bounds.height, 143, 589)
    return {x,y}
  }
  function cancel() {
    active.current = null
    snow.cancel()
  }
  function choose(i:number) {
    cancel()
    snow.select(i)
    setMode(i)
    wake.current()
  }

  return <main className="snow" tabIndex={-1} aria-label="ゆきあそび">
    <canvas ref={canvas} className="field" tabIndex={0} aria-label="ゆきはら"
      aria-description="ゆきを タッチ。キーボードでは やじるしで うごいて スペースで あそぶ"
      onPointerDown={e=>{
        if (active.current!==null || e.button!==0) return
        if (e.clientY < e.currentTarget.getBoundingClientRect().height * (snow.selected ? .17 : .22)) return
        active.current=e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        cursor.current=undefined
        snow.down(point(e),performance.now())
        wake.current()
      }}
      onPointerMove={e=>{
        if (active.current!==e.pointerId) return
        const samples = e.nativeEvent.getCoalescedEvents?.() ?? []
        const now = performance.now()
        if (samples.length) {
          const b = e.currentTarget.getBoundingClientRect()
          for (const sample of samples) snow.move({
            x:limit((sample.clientX-b.left)*1000/b.width,9,991),
            y:limit((sample.clientY-b.top)*600/b.height,143,589),
          },now)
        } else snow.move(point(e),now)
        wake.current()
      }}
      onPointerUp={e=>{
        if (active.current!==e.pointerId) return
        snow.up(point(e),performance.now())
        cancel()
        wake.current()
      }}
      onPointerCancel={e=>{ if (active.current===e.pointerId) cancel() }}
      onLostPointerCapture={e=>{ if (active.current===e.pointerId) cancel() }}
      onBlur={()=>{cursor.current=undefined; wake.current()}}
      onKeyDown={e=>{
        const p = cursor.current ?? {x:650,y:372}
        if (e.key==='Enter' || e.key===' ') {
          if (!e.repeat) snow.down({...p},performance.now())
        } else if (e.key==='ArrowLeft') p.x = Math.max(9,p.x-24)
        else if (e.key==='ArrowRight') p.x = Math.min(991,p.x+24)
        else if (e.key==='ArrowUp') p.y = Math.max(143,p.y-24)
        else if (e.key==='ArrowDown') p.y = Math.min(589,p.y+24)
        else return
        e.preventDefault()
        cursor.current = p
        snow.move({...p},performance.now())
        wake.current()
      }}
      onKeyUp={e=>{
        if ((e.key==='Enter' || e.key===' ') && cursor.current) {
          snow.up(cursor.current,performance.now())
          wake.current()
        }
      }}>ゆきを さわってね</canvas>
    <button className={'friends'+(joy?' happy':'')} aria-label="プリンと マフィンに てつだってもらう"
      onClick={()=>{cancel(); snow.assist(performance.now()); wake.current()}}>
      <span className="purin"/><span className="muffin"/>
    </button>
    <div className="hint" role="status">{message}</div>
    <a href="#/" className="round home" aria-label="おうち" title="おうち" onClick={()=>play('press')}><Icon name="home"/></a>
    <button className="round reset" aria-label="やりなおす" title="やりなおす"
      onClick={()=>{cancel(); dialog.current?.showModal()}}><Icon name="reset"/></button>
    <div role="group" aria-label="どうぐを えらぶ" className="tools">
      {tools.map(([title],i)=><TapButton key={title} aria-pressed={mode===i}
        onTap={()=>choose(i)}>
        <Cloud/><i className="snow-tool" aria-hidden="true"/><span>{title}</span>
      </TapButton>)}
    </div>
    <TapButton className="round undo" aria-label="ひとつ もどす" disabled={!canUndo}
      onTap={()=>{cancel(); snow.undo(); wake.current()}}><Icon name="undo"/></TapButton>
    {broken && <button className="retry" onClick={()=>{setBroken(false);sheet.src=sheet.src}}>えを よみなおす</button>}
    <dialog ref={dialog} aria-labelledby="resetLabel">
      <h2 id="resetLabel">ゆきを まっさらにする？</h2>
      <form method="dialog">
        <button autoFocus>もどる</button>
        <button onClick={()=>{
          snow = new SnowWorld()
          choose(mode)
        }}>まっさらにする</button>
      </form>
    </dialog>
  </main>
}
