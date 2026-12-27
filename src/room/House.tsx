import { Mailbox } from './Mailbox'
import { Daily } from './Daily'
import { useRef } from 'react'
import { areas, type Area } from './life'
import { Picture } from './Art'
import { play } from '../sound'
import './house.css'

const spaces = {
  living: ['sofa', { dance:'ダンス', blocks:'ぶろっく' }],
  kitchen: ['kitchen', { meal:'ごはん', pudding:'プリンやさん', factory:'おかしこうじょう' }],
  bath: ['tub', { bath:'おふろあそび' }],
  bedroom: ['bed', { bedtime:'ねかしつけ', doctor:'おいしゃさん' }],
  garden: ['slide', { snow:'ゆきあそび', hide:'かくれんぼ', shoot:'まとあて' }],
  entrance: ['train', { delivery:'おにもつやさん', sorting:'おにもつしわけ' }],
  studio: ['easel', { kindergarten:'ようちえん', study:'おべんきょう' }],
} as const

export function House({ area, travel, wash }: {
  area: Area, travel: (area: Area) => void, wash: () => void
}) {
  const menu = useRef<HTMLDialogElement>(null)
  return <>
    <button className="house-open" aria-label="おうち" onClick={() => { play('press'); menu.current?.showModal() }}>
      <svg viewBox="0 0 64 60" aria-hidden="true" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
        <path fill="#ffea96" d="M9 21h46v34H9z"/><path fill="#ff7960" d="M2 26 32 3l30 23z"/>
        <path fill="#85decb" d="M24 55V42a8 8 0 0 1 16 0v13z"/>
      </svg>
    </button>
    <dialog ref={menu} className="room-panel album house-menu" aria-label="おうち">
      <header><h2>{areas[area]} で あそぶ</h2><button onClick={() => menu.current?.close()}>とじる</button></header>
      <div className="album-tools">
        {Object.entries(spaces[area][1]).map(([id, title]) =>
          <a key={id} href={'#/' + id} onClick={() => play('press')}>{title}</a>)}
        {area === 'bath' && <button onClick={() => { wash(); menu.current?.close() }}>ぜんぶ あらう</button>}
      </div>
      <h2>みんなで どこへ いく？</h2>
      <div className="house-areas">
        {(Object.keys(areas) as Area[]).map(key => <button key={key} aria-pressed={key === area}
          onClick={() => { play('press'); travel(key); menu.current?.close() }}>
          <Picture item={spaces[key][0]}/>{areas[key]}</button>)}
        <Daily close={() => menu.current?.close()}/>
      </div>
      <Mailbox close={() => menu.current?.close()}/>
      <div className="album-tools"><a href="#/town">まちへ いく</a></div>
    </dialog>
  </>
}
