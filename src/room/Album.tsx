import type { Owned } from './copies'
import { stockWork } from './market'
import { useRef, useState } from 'react'
import { Flan } from '../games/pudding/Art'
import { colors, shapes } from '../games/pudding/shop'
import { Dessert } from '../games/factory/Dessert'
import { product, names } from '../games/factory/line'
import { Art } from '../games/kindergarten/Art'
import objects from '../art/objects.webp'
import { Avatar, Picture } from './Art'
import { residents, friends, places, type Room, type Resident } from './model'
import { savedAreas, restoreArea, layout, type Area, type Work } from './life'
import { life, remember, useRoom } from './store'
import { reopen } from './projects'
import { displayName } from './Stage'
import { play } from '../sound'
import './album.css'

const titles = { flan:'プリン', sweet:'おかし', drawing:'おえかき', snow:'ゆきだるま',
  outfit:'おようふく', layout:'もようがえ', photo:'きねんしゃしん' }

export function StockPicture({ item }: { item: Owned }) {
  const { room } = useRoom()
  const work = stockWork(room,item)
  return work ? <span className="room-picture handmade"><WorkArt work={work}/></span> : <Picture item={item}/>
}

export function WorkArt({ work }: { work: Work }) {
  switch (work.kind) {
    case 'flan': return <Flan dish={work.dish}/>
    case 'sweet': return <Dessert dish={product(work.line)}/>
    case 'drawing': return <Art strokes={work.strokes}/>
    case 'snow': return <svg viewBox="56 8 370 433" style={{ height: Math.min(100, work.size + 46) + '%' }}>
      <image href={objects} width="1774" height="887"/>
    </svg>
    default: return <span className="album-scene" data-area={work.area}>
      {work.area === 'kitchen' && <span className="album-prop kitchen-stove"><Picture item="kitchen"/></span>}
      {work.kind !== 'outfit' && places.map(slot => {
        const item = work.furniture[slot]
        return item && <span className="album-prop" data-at={slot} key={slot}><Picture item={item}/></span>
      })}
      {work.kind !== 'layout' && <span className="album-friends">
        {friends.map(who => <Avatar key={who} who={who} outfit={work.outfits[who]} pose="smile"/>)}
      </span>}
    </span>
  }
}

export function snapshot(room: Room, area: Area) {
  return { area, outfits: room.outfits ?? {}, furniture: layout(room, area) }
}

export function Album({ area, guests, onArea, editing }: { area: Area, guests: Resident[], onArea: (area: Area) => void, editing: boolean }) {
  const { room, name, issue } = useRoom()
  const dialog = useRef<HTMLDialogElement>(null)
  const [id, select] = useState('')
  const [stars, filter] = useState(false)
  const [busy, lock] = useState(false)
  const [note, say] = useState('')
  const works = room.life?.works ?? []
  const work = works.find(item => item.id === id)
  const shown = works.find(item => item.id === room.life?.display)
  const snow = works.find(item => item.kind === 'snow')
  const list = works.filter(item => !stars || item.favorite)
  function open(id = '') {
    select(id)
    say('')
    filter(false)
    play('press')
    dialog.current?.showModal()
  }
  async function run(job: () => Promise<boolean>, message: string) {
    if (busy) return
    lock(true)
    try {
      const ok = await job()
      say(ok ? message : 'もういちど ためしてね')
      play(ok ? 'win' : 'press')
    } finally { lock(false) }
  }
  function feed(who: Resident) {
    void run(() => life({ op: 'eat', id, who }), displayName(who,name) + '「' + (work?.kind === 'flan' && who === 'purin'
      || work?.kind === 'sweet' && work.line.some(part => part === residents[who].food)
      ? residents[who].yum : 'おいしい！') + '」')
  }
  async function restore() {
    if (!work || !('area' in work)) return false
    if (!await life({ op:'restore', id:work.id })) return false
    if (work.kind !== 'outfit') onArea(restoreArea(work.area))
    return true
  }
  return <>
    {!editing && <button className="album-open" onClick={() => open()} aria-label="おもいで">
      <svg viewBox="0 0 64 64" aria-hidden="true" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
        <rect x="7" y="6" width="49" height="53" rx="8" fill="#ff9eae"/>
        <path d="M17 7V58M36 46C4 21 36 14 36 27C45 9 63 30 36 46" fill="#fff7d4"/>
      </svg>
    </button>}
    {shown && !editing && <button className="album-hanging" aria-label="かざった さくひん" onClick={() => open(shown.id)}>
      <WorkArt work={shown}/></button>}
    {snow && (area === 'garden' || area === 'living') && <span className="album-snow"><WorkArt work={snow}/></span>}
    <dialog ref={dialog} className="room-panel album" aria-label="おもいで" onCancel={e => { if (busy) e.preventDefault() }}>
      <header>
        {work && <button disabled={busy} onClick={() => { select(''); say('') }}>もどる</button>}
        <h2>{work ? titles[work.kind] : 'おもいで'}</h2>
        <button disabled={busy} onClick={() => dialog.current?.close()}>とじる</button>
      </header>
      {(issue || note) && <p role="status">{issue || note}</p>}
      {work ? <>
        <div className="album-view"><WorkArt work={work}/></div>
        <p>{work.kind === 'sweet' ? product(work.line).map(part => names[part]).join(' → ')
          : work.kind === 'flan' ? (work.dish.extra === 4 ? 'おおきな ' : '') + colors[work.dish.color] + '・' + shapes[work.dish.shape]
          : 'area' in work ? savedAreas[work.area] : ''}</p>
        <div className="album-tools">
          <button disabled={busy} aria-pressed={!!work.favorite} onClick={() => run(() => life({ op:'favorite', id }), '')}>
            {work.favorite ? '★' : '☆'} おきにいり</button>
          <button disabled={busy} onClick={() => run(() => life({ op:'display', id }), '')}>{shown === work ? 'はずす' : 'かざる'}</button>
          {'area' in work ? <button disabled={busy} onClick={() => run(restore, 'もどしたよ！')}>{work.kind !== 'outfit' && restoreArea(work.area) !== work.area ? 'リビングに もどす' : 'このときに もどす'}</button>
            : work.kind !== 'snow' && <button onClick={() => reopen(work)}>また つくる</button>}
        </div>
        {(work.kind === 'sweet' || work.kind === 'flan') && (work.eaten ? <p>{work.stock ? 'もちものから つかったよ' : 'ごちそうさま！'}</p> : <>
          <p>{work.servings && 'あと ' + work.servings + 'こ　'}だれに たべさせる？</p>
          <div className="album-tools">{(['tomori', ...guests] as Resident[]).map(who => <button key={who} disabled={busy} onClick={() => feed(who)}>
            <Avatar who={who}/>{displayName(who,name)}</button>)}</div>
        </>)}
      </> : <>
        <div className="album-tools">
          {(['outfit','layout','photo'] as const).map(kind => <button key={kind} disabled={busy}
            onClick={() => run(() => remember({ kind, ...snapshot(room, area) }), 'のこしたよ！')}>
            {kind === 'photo' ? 'しゃしんを とる' : titles[kind] + 'を のこす'}</button>)}
          <button aria-pressed={stars} onClick={() => filter(!stars)}>★ おきにいり</button>
        </div>
        {!list.length && <p>{stars ? 'すきな さくひんに ほしを つけよう' : 'プリンや おかしを つくってみよう！'}</p>}
        <div className="album-list">
          {list.map(item => <button key={item.id} onClick={() => { select(item.id); say(''); dialog.current?.scrollTo(0,0) }}>
            <span><WorkArt work={item}/></span>
            {item.favorite ? '★ ' : ''}{titles[item.kind]}
          </button>)}
        </div>
      </>}
    </dialog>
  </>
}
