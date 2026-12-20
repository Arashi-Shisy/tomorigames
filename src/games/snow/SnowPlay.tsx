import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Icon } from '../../Icon'
import { play } from '../../sound'
import { SnowWorld, limit, tools, type Point } from './world'
import { drawField, frames, sheet } from './render'
import './snow.css'

// Keep this tab's snow when visiting the cover. No tracking or persistent storage.
let snow = new SnowWorld(true)

function ToolArt({index}: {index:number}) {
  const [x,y,w,h] = frames[index]
  return <svg aria-hidden="true" viewBox={[x,y,w,h].join(' ')}>
    <clipPath id={'art'+index}><rect x={x} y={y} width={w} height={h}/></clipPath>
    <filter id={'edge'+index} x={x} y={y} width={w} height={h} filterUnits="userSpaceOnUse">
      <feComponentTransfer><feFuncA type="linear" slope="2.5" intercept="-1.4"/></feComponentTransfer>
    </filter>
    <image href={sheet.src} width="1774" height="887" filter={'url(#edge'+index+')'} clipPath={'url(#art'+index+')'}/>
  </svg>
}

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
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    const surface = canvas.current!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    function draw(now:number) {
      frame = 0
      snow.tick(now,motion.matches)
      drawField(surface,snow,now,motion.matches,cursor.current)
      setMessage(snow.message)
      const happy = now-snow.joy < 1800
      setJoy(happy)
      if (happy || snow.terrain.settling || snow.flights.length || snow.particles.length ||
        (snow.mode===4 && !motion.matches)) request()
    }
    function request() {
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
      cancelAnimationFrame(frame)
    }
  }, [])

  function point(e:PointerEvent<HTMLCanvasElement>) {
    const bounds = e.currentTarget.getBoundingClientRect()
    const x = limit(1000*(e.clientX-bounds.left)/bounds.width, 75, 925)
    const y = limit(600*(e.clientY-bounds.top)/bounds.height, 190, 406)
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
        active.current=e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        cursor.current=undefined
        snow.down(point(e),performance.now())
        wake.current()
      }}
      onPointerMove={e=>{
        if (active.current!==e.pointerId) return
        snow.move(point(e),performance.now())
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
          if (!e.repeat) {
            snow.down(p,performance.now())
            snow.up(p,performance.now())
          }
        } else if (e.key==='ArrowLeft') p.x = Math.max(75,p.x-42)
        else if (e.key==='ArrowRight') p.x = Math.min(925,p.x+42)
        else if (e.key==='ArrowUp') p.y = Math.max(190,p.y-35)
        else if (e.key==='ArrowDown') p.y = Math.min(406,p.y+35)
        else return
        e.preventDefault()
        cursor.current = p
        wake.current()
      }}>ゆきを さわってね</canvas>
    <button className={'friends'+(joy?' happy':'')} aria-label="プリンと マフィンに てつだってもらう"
      onClick={()=>{cancel(); snow.assist(performance.now()); wake.current()}}>
      <span className="purin"/><span className="muffin"/>
    </button>
    <div className="hint" role="status">{message}</div>
    <a href="#/" className="round home" aria-label="おうち" title="おうち" onClick={()=>play('press')}><Icon name="home"/></a>
    <button className="round reset" aria-label="やりなおす" title="やりなおす"
      onClick={()=>{cancel(); dialog.current?.showModal()}}><Icon name="reset"/></button>
    <div role="group" aria-label="あそびを えらぶ" className="tools">
      {tools.map(([title],i)=><button key={title} aria-pressed={mode===i}
        onPointerUp={e=>{
          // A tap immediately after a swipe can lose its synthesized click.
          const rect = e.currentTarget.getBoundingClientRect()
          if (e.pointerType === 'touch' && e.isPrimary && e.clientX >= rect.left && e.clientX <= rect.right &&
            e.clientY >= rect.top && e.clientY <= rect.bottom) choose(i)
        }}
        onClick={()=>{ if (snow.mode !== i) choose(i) }}>
        <Cloud/><ToolArt index={i}/><span>{title}</span>
      </button>)}
    </div>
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
