import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Avatar, Picture } from './Art'
import { Shower, Treasure } from './Daily'
import { life, useRoom } from './store'
import { items, residents } from './model'
import { play } from '../sound'

const titles = { letter:'おてがみ', treasure:'たからさがし', speech:'きいて きいて！',
  gift:'プレゼント', party:'パーティーだよ！', birthday:'おたんじょうび おめでとう！' }

export function Mailbox({ close }: { close: () => void }) {
  const { room } = useRoom()
  const messages = room.life?.inbox ?? []
  const [selected, select] = useState('')
  const [hunt, search] = useState('')
  const [busy, lock] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const mail = messages.find(m => m.id === selected)
  const next = messages.find(m => !m.opened)
  const hidden = messages.find(m => m.id === hunt && !m.opened)
  function open(id = '') {
    play('press')
    close()
    select(id)
    dialog.current?.showModal()
    dialog.current?.scrollTo(0,0)
  }
  async function receive(id: string) {
    if (busy) return
    lock(true)
    const ok = await life({ op:'open', id })
    if (hunt) { search(''); open(id) }
    if (ok) play('win')
    lock(false)
  }
  return <>
    <div className="album-tools"><button onClick={() => open()}>おてがみ {messages.filter(m => !m.opened).length}</button></div>
    {createPortal(<>
      {hidden ? <Treasure seed={hidden.id} found={() => void receive(hidden.id)}/> :
        next && <button className="post-call today-call" onClick={() => open(next.id)}>
          <Avatar who={next.who} pose="smile"/><span>{next.kind === 'speech' ? next.text : titles[next.kind]}</span>
        </button>}
      <dialog ref={dialog} className="room-panel album mail" aria-label="おてがみ">
        {mail && (mail.kind === 'party' || mail.kind === 'birthday') && <Shower event={mail.kind}/>}
        <header>
          {mail && <button onClick={() => select('')}>もどる</button>}
          <h2>{mail ? titles[mail.kind] : 'おてがみ'}</h2>
          <button onClick={() => dialog.current?.close()}>とじる</button>
        </header>
        {mail ? <>
          <div className="daily-art">
            <Avatar who={mail.who} pose="smile" outfit={room.outfits?.[mail.who]}/>
            {mail.item && (mail.opened || mail.kind !== 'treasure') && <Picture item={mail.item}/>}
            {mail.kind === 'birthday' && <Picture item="cake"/>}
            {mail.kind === 'party' && <Avatar who={mail.who === 'purin' ? 'muffin' : 'purin'} pose="smile"/>}
          </div>
          <p>{residents[mail.who].name}「{mail.text || titles[mail.kind]}」</p>
          <div className="album-tools">{mail.opened ? mail.item && items[mail.item].name + 'を もらったよ！'
            : <button disabled={busy} onClick={() => {
              if (mail.kind === 'treasure') { search(mail.id); dialog.current?.close() }
              else void receive(mail.id)
            }}>{mail.kind === 'treasure' ? 'さがす' : mail.item ? 'もらう' : 'ありがとう！'}</button>}</div>
        </> : <div className="album-tools">
          {!messages.length && 'まだ ないよ'}
          {messages.map(m => <button key={m.id} onClick={() => open(m.id)}>
            <Avatar who={m.who}/>{!m.opened && '★'}{titles[m.kind]} {m.text.slice(0,8)}</button>)}
        </div>}
      </dialog>
    </>, document.body)}
  </>
}
