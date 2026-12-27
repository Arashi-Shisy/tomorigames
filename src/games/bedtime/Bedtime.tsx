import { trick } from '../../tricks'
import { life, reward, useRoom } from '../../room/store'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play } from '../../sound'
import { care, fresh, items, names, stage, tick, type Action } from './model'
import { art, Sleeper, Speech } from './Sleeper'
import './bedtime.css'

const tune = [523,659,784,1047,988,784,659,0,587,698,880,784,659,587,523,0]
type Target = 'head' | 'belly' | 'feet' | 'quilt' | 'item'
type Drag = { pointer: number, index: number, target: Target, x: number, y: number,
  lastX: number, lastY: number, moved: boolean, rubbed: boolean }
let saved = [fresh(), fresh()]
let night = false

export function Bedtime() {
  const looks = useRoom().room.life?.looks
  const [children, setChildren] = useState(() => {
    saved = saved.map((child,i) => {
      const sleeping = looks?.[i ? 'muffin' : 'purin']?.sleeping
      if (sleeping === undefined || sleeping === (stage(child) === 3)) return child
      return { ...fresh(), rest:sleeping ? 9 : 0 }
    })
    return saved
  })
  const [dark, setDark] = useState(night)
  const [music, setMusic] = useState(false)
  const [selected, select] = useState(-1)
  const [ghost, setGhost] = useState<{ item: number, x: number, y: number }>()
  const [lift, setLift] = useState<{ index: number, dy: number }>()
  const [paused, pause] = useState(false)
  const board = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const drag = useRef<Drag | null>(null)

  function update(next: typeof saved) {
    next.forEach((child, i) => {
      const sleeping = stage(child) === 3
      if (sleeping !== (stage(saved[i]) === 3)) {
        const who = i ? 'muffin' : 'purin'
        void life({ op: 'look', who, look: { sleeping } })
        if (sleeping) reward('bedtime', who)
      }
    })
    saved = next
    setChildren(next)
  }

  useEffect(() => {
    if (paused) return
    let beat = 0
    const timer = window.setInterval(() => {
      if (document.hidden) return
      if (saved.some(c => c.until || c.surprise)) update(saved.map(c => tick(c, 200)))
      if (beat % 20 === 0 && saved.some(c => stage(c) === 3)) play('breath')
      if (music && beat % 3 === 0) {
        const note = tune[(beat / 3) % tune.length]
        if (note) play('music', note)
      }
      beat++
    }, 200)
    return () => clearInterval(timer)
  }, [paused, music])

  function act(index: number, action: Action, item?: number) {
    if (action === 'feet' && stage(saved[index]) === 3) trick('laugh')
    update(saved.map((c,i) => i === index ? care(c, action, item) : c))
    play(action === 'feet' ? 'giggle' : action === 'water' ? 'pour' :
      action === 'belly' || action === 'head' ? 'pat' : 'press')
  }
  function give(index: number, item: number) {
    act(index, item === 3 ? 'water' : 'toy', item)
    select(-1)
  }
  function tap(target: Target, i: number) {
    if (target === 'item') {
      select(selected === i ? -1 : i)
      play('press')
    } else if (selected >= 0) give(i, selected)
    else if (target === 'quilt') act(i, saved[i].covered ? 'uncover' : 'cover')
    else act(i, target)
  }
  function clear() {
    drag.current = null
    setGhost(undefined)
    setLift(undefined)
  }
  function move(e: PointerEvent) {
    const g = drag.current
    if (!g || g.pointer !== e.pointerId) return
    const {clientX:x, clientY:y} = e
    if (!g.moved && Math.hypot(x-g.x,y-g.y) < 7) return
    g.moved = true
    if (g.target === 'item') setGhost({item:g.index,x,y})
    else if (g.target === 'quilt' || (g.target === 'belly' && saved[g.index].covered)) setLift({index:g.index,dy:y-g.y})
    else if (selected < 0 && (g.target === 'head' || g.target === 'feet')) {
      if (g.rubbed && Math.hypot(x-g.lastX,y-g.lastY) < 65) return
      if (!g.rubbed || (g.target === 'head' && stage(saved[g.index]) < 3)) {
        act(g.index,g.target)
        g.rubbed = true
        g.lastX = x
        g.lastY = y
      }
    }
  }
  function end(e: PointerEvent) {
    const g = drag.current
    if (!g || g.pointer !== e.pointerId) return
    clear()
    if (!g.moved) return tap(g.target,g.index)
    const rect = board.current!.getBoundingClientRect()
    if (g.target === 'item') {
      if (e.clientY <= rect.bottom && e.clientY >= rect.top && e.clientX >= rect.left && e.clientX <= rect.right)
        give(e.clientX < rect.left + rect.width/2 ? 0 : 1, g.index)
    } else if ((g.target === 'quilt' || (g.target === 'belly' && saved[g.index].covered)) && Math.abs(e.clientY-g.y) > 12) {
      act(g.index, e.clientY < g.y ? 'cover' : 'uncover')
    }
  }
  function input(target: Target, index: number) {
    return {
      onPointerDown(e: PointerEvent<HTMLButtonElement>) {
        if (drag.current || e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = {target,index,pointer:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false,rubbed:false}
      },
      onPointerMove: move, onPointerUp: end,
      onLostPointerCapture(e: PointerEvent) { if (drag.current?.pointer === e.pointerId) clear() },
      onClick(e: {detail:number}) { if (!e.detail) tap(target,index) },
    }
  }

  return <main className={'bedtime' + (dark ? ' night' : '')} tabIndex={-1} aria-label="ねかしつけ">
    <div className="bed-room">
      <div className="bed-board" ref={board}>
        {children.map((c,i) => {
          const sleeping = stage(c) === 3
          const offset = lift?.index === i ? lift.dy : undefined
          return <section key={i} aria-label={names[i]} data-reaction={c.reaction}
            className={'bed-side' + (sleeping ? ' asleep' : '') + (c.covered ? ' covered' : '')}>
            <Sleeper small={!!i} child={c}/>
            <button className="bed-head" aria-label={names[i]+'を なでなで'} {...input('head',i)}/>
            {!c.covered && <button className="bed-feet" aria-label={names[i]+'を こちょこちょ'} {...input('feet',i)}/>}
            <button className="bed-quilt" aria-label={names[i]+'の おふとん'} aria-pressed={c.covered}
              style={offset === undefined ? undefined : {top:'clamp(58%, calc('+(c.covered ? 64 : 86)+'% + '+offset+'px), 88%)',transition:'none'}}
              {...input('quilt',i)}>
              <img src={art(6+i)} alt=""/>
              <span/>
            </button>
            <button className="bed-belly" aria-label={names[i]+'を とんとん'} {...input('belly',i)}/>
            {c.toys.map((item,j) => <img key={j} className="bed-toy" src={art(item)} alt=""
              style={{left:(j%2 ? 65 : 6) + (j%2 ? -1 : 1)*((j*13)%29)+'%',top:57+(j*11)%26+'%',rotate:(j%2 ? 10 : -10)+'deg'}}/>)}
            {c.reaction === 'water' && <img className="bed-drink" src={art(3)} alt=""/>}
            {(c.reaction === 'head' || c.reaction === 'belly') && <b key={c.rest+'-'+c.taps} className="bed-heart">♥</b>}
            {sleeping && !c.reaction && <b className="bed-zzz">Z z z</b>}
            <Speech child={c}/>
          </section>
        })}
      </div>
    </div>
    <div className="bed-shelf">
      {items.map((name,i) => {
        const content = <><img src={art(i)} alt=""/><span>{name}</span></>
        return i < 4 ? <button key={name} aria-pressed={selected === i} {...input('item',i)}>{content}</button> :
          <TapButton key={name} aria-pressed={i === 4 ? music : !dark} onTap={() => {
            select(-1)
            if (i === 4) setMusic(!music)
            else {
              night = !dark
              setDark(night)
              if (!night) update(saved.map(c => stage(c) === 3 ? care(c,'light') : c))
              play('press')
            }
          }}>{content}{i === 4 && music && <b>♪</b>}</TapButton>
      })}
    </div>
    {ghost && <img className="bed-ghost" style={{left:ghost.x,top:ghost.y}} src={art(ghost.item)} alt=""/>}
    <a className="round home" href="#/" aria-label="ホーム"><Icon name="home"/></a>
    <TapButton className="round reset" aria-label="やりなおす" onTap={() => {
      clear(); pause(true); dialog.current?.showModal()
    }}><Icon name="reset"/></TapButton>
    <dialog ref={dialog} aria-labelledby="reset-bed" onClose={() => pause(false)}>
      <h2 id="reset-bed">あたらしく はじめる？</h2>
      <form method="dialog"><button autoFocus>つづける</button><button onClick={() => {
        update([fresh(),fresh()]); night = false; setDark(false); setMusic(false); select(-1)
      }}>はじめから</button></form>
    </dialog>
  </main>
}
