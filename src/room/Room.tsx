import { useEffect, useRef, useState } from 'react'
import { displayName, Stage } from './Stage'
import { Icon } from '../Icon'
import { play } from '../sound'
import { Avatar, ShirtIcon, Coin, GiftIcon, Picture, StoreIcon, Wallet } from './Art'
import { clothes, friends, furniture, gifts, isFood, items, residents, type Gift, type Furniture,
  type Item, type Move, type Resident, type Clothing } from './model'
import { move, useRoom } from './store'

const panels = { shop: 'おみせ', presents: 'プレゼント', decorate: 'もようがえ', dress: 'きせかえ' }
type Panel = keyof typeof panels
const isGift = (item: Item): item is Gift => item in gifts
const catalogs = { presents: gifts, decorate: furniture, dress: clothes }
type Category = keyof typeof catalogs
const categories = Object.keys(catalogs) as Category[]

export function Room() {
  const { room, status, name: player } = useRoom()
  const dialog = useRef<HTMLDialogElement>(null)
  const [panel, setPanel] = useState<Panel>('shop')
  const [category, setCategory] = useState<Category>('presents')
  const [selected, setSelected] = useState<Resident>('tomori')
  const [paused, setPaused] = useState(false)
  const [purchase, setPurchase] = useState<Item>()
  const [present, setPresent] = useState<Gift>()
  const [placing, setPlacing] = useState<Furniture>()
  const [happy, setHappy] = useState<Resident>()
  const [received, setReceived] = useState<Gift>()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const shopping = panel === 'shop'
  const catalog = catalogs[category]
  const choices = (Object.keys(catalog) as Item[]).filter(item => shopping || category === 'dress' || room.bag[item])
  const placed = Object.values(room.furniture)
  const editing = !!(present || placing)

  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => {
      setMessage('')
      setHappy(undefined)
    }, 2600)
    return () => window.clearTimeout(timer)
  }, [message, room.revision])

  function clear() {
    setMessage('')
    setHappy(undefined)
    setReceived(undefined)
    setPresent(undefined)
    setPlacing(undefined)
    setPurchase(undefined)
  }

  function open(next: Panel, tab: Category = 'presents') {
    clear()
    play('press')
    setPanel(next)
    setPaused(true)
    setCategory(next === 'shop' ? tab : next)
    dialog.current?.scrollTo(0, 0)
    if (!dialog.current?.open) dialog.current?.showModal()
  }

  function choose(item: Item) {
    play('press')
    if (shopping || !room.bag[item]) {
      dialog.current?.scrollTo(0, 0)
      setPurchase(item)
      return
    }
    if (!(item in clothes)) dialog.current?.close()
    if (isGift(item)) setPresent(item)
    else if (item in clothes) void commit({ action: 'dress', item: item as Clothing, target: selected })
    else setPlacing(item as Furniture)
  }

  async function commit(command: Exclude<Move, { action: 'earn' }>) {
    if (busy) return
    setBusy(true)
    const ok = await move(command)
    setBusy(false)
    const boughtClothes = ok && command.action === 'buy' && command.item in clothes
    if (!boughtClothes) dialog.current?.close()
    clear()
    if (!ok) {
      setMessage('もういちど えらんでね')
      return
    }
    play(command.action === 'buy' ? 'coin' : 'win')
    if (command.action === 'give') {
      setHappy(command.target)
      setReceived(command.item)
      setMessage(isFood(command.item) ? 'おいしい！' : residents[command.target].thanks)
    } else if (command.action === 'dress') {
      setHappy(command.target)
      setMessage('にあうね！')
    } else if (command.action === 'buy') {
      if (boughtClothes) setPanel('dress')
      else setMessage(items[command.item].name + 'を かったよ！')
    } else {
      setMessage(command.target === 'bag' ? 'しまったよ！' : 'すてきだね！')
    }
  }

  function greet(who: Resident) {
    setSelected(who)
    if (present) return commit({ action: 'give', item: present, target: who })
    play('giggle')
    setHappy(undefined)
    setMessage('')
  }

  return <main className="room" tabIndex={-1} aria-label="おへや">
    <a className="round home" href="#/" aria-label="ホーム"><Icon name="home"/></a>
    <Wallet/>
    <Stage room={room} player={player} selected={selected} busy={busy} paused={paused}
      present={present} placing={placing} cheering={happy} received={received} message={message} onChoose={greet}
      onPlace={slot => placing && commit({ action: 'place', item: placing, target: slot })}/>
    <nav className="room-actions" aria-label="おへやで あそぶ">
      {editing ? <>
        <button className="room-action" onClick={clear} disabled={busy}><Icon name="undo"/>やめる</button>
        {placing && placed.includes(placing) &&
          <button className="room-action mint" disabled={busy}
            onClick={() => commit({ action: 'place', item: placing, target: 'bag' })}>しまう</button>}
      </> : <>
        <button className="room-action pink" onClick={() => open('shop')}><StoreIcon/>おみせ</button>
        <button className="room-action" onClick={() => open('presents')}><GiftIcon/>プレゼント</button>
        <button className="room-action sky" onClick={() => open('dress')}><ShirtIcon/>きせかえ</button>
        <button className="room-action mint" aria-label="もようがえ" onClick={() => open('decorate')}><Picture item="sofa"/>もようがえ</button>
      </>}
    </nav>
    <dialog className="room-panel" ref={dialog} aria-labelledby="room-title"
      onClose={() => setPaused(false)}
      onCancel={event => { if (busy) event.preventDefault() }}>
      <header>
        <h2 id="room-title">{panels[panel]}</h2>
        {(shopping || purchase) && <Wallet/>}
        <button className="round" aria-label="とじる" disabled={busy} onClick={() => dialog.current?.close()}>
          <svg viewBox="0 0 36 36" aria-hidden="true" stroke="currentColor" strokeWidth="6" strokeLinecap="round">
            <path d="M7 7 29 29M29 7 7 29"/>
          </svg>
        </button>
      </header>
      {purchase ? <div className="room-confirm">
        <Picture item={purchase} who={selected}/>
        <div>{items[purchase].name}</div>
        <div><Coin/>{items[purchase].price} で かう？</div>
        <div className="room-actions">
          <button className="room-action mint" disabled={busy} onClick={() => setPurchase(undefined)}>やめる</button>
          <button className="room-action" disabled={busy || room.coins < items[purchase].price}
            onClick={() => commit({ action: 'buy', item: purchase, target: String(items[purchase].price) })}>かう</button>
        </div>
      </div> : <>
        {shopping && <div className="room-tabs">
          {categories.map(tab => <button key={tab} aria-pressed={category === tab}
            onClick={() => setCategory(tab)}>{tab === 'decorate' ? 'かぐ' : tab === 'dress' ? 'おようふく' : panels[tab]}</button>)}
        </div>}
        {panel === 'dress' && <div className="room-tabs">
          {friends.map(who => <button key={who} aria-pressed={selected === who} onClick={() => setSelected(who)}>
            <Avatar who={who} outfit={room.outfits?.[who]}/><span>{displayName(who, player)}</span>
          </button>)}
        </div>}
        <div className="room-catalog" data-panel={panel}>
          {panel === 'dress' && <button className="room-item" aria-pressed={!room.outfits?.[selected]}
            disabled={busy} onClick={() => commit({ action: 'dress', item: 'usual', target: selected })}>
            <Avatar who={selected}/><span>いつもの</span><span>{room.outfits?.[selected] ? 'きる' : 'きてるよ'}</span>
          </button>}
          {choices.map(item => {
            const { name, price } = items[item]
            const owned = !isGift(item) && !!room.bag[item]
            const priced = shopping || (!owned && panel === 'dress')
            const wearing = room.outfits?.[selected] === item
            return <button key={item} className="room-item" aria-pressed={panel === 'dress' ? wearing : undefined}
              disabled={busy || (shopping && owned) || (priced && price > room.coins)} onClick={() => choose(item)}>
              <Picture item={item} who={selected}/>
              <span>{name}</span>
              <span>{shopping && owned ? 'もってる' : priced ? <><Coin/>{price}</>
                : isGift(item) ? (isFood(item) ? 'おなか' : 'しあわせ') + ' × ' + room.bag[item]
                : panel === 'dress' ? wearing ? 'きてるよ' : 'きる'
                : placed.includes(item as Furniture) ? 'うごかす' : 'おく'}</span>
            </button>
          })}
        </div>
        {!choices.length && <div className="room-empty">
          <p>{panel === 'decorate' ? 'おみせで かぐを えらぼう！' : 'ゲームで あつめよう！'}</p>
          <button className="room-action pink" onClick={() => open('shop', category)}><StoreIcon/>おみせ</button>
        </div>}
        {(shopping || panel === 'dress') && choices.some(item => items[item].price > room.coins && (isGift(item) || !room.bag[item])) &&
          <p>コインは ゲームで もらえるよ</p>}
        {shopping && status === 'local' && <small>このききに ほぞんずみ</small>}
      </>}
    </dialog>
  </main>
}
