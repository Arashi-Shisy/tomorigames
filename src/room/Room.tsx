import { careNeeds, giftResponse } from './careWants'
import { guestRoom, neighbors } from './guests'
import type { Household } from './useGuests'
import { GuestButton } from './GuestButton'
import { inventory, kind, nextPiece, type Owned, type Piece } from './copies'
import { trick } from '../tricks'
import { Album, snapshot, StockPicture } from './Album'
import { House } from './House'
import { areas, isPot, layout, type Area, type Pot } from './life'
import { useEffect, useRef, useState } from 'react'
import { displayName, Stage } from './Stage'
import { Icon } from '../Icon'
import { play } from '../sound'
import { Avatar, ShirtIcon, Coin, GiftIcon, Picture, StoreIcon, Wallet } from './Art'
import { MaterialsDialog } from './MaterialsDialog'
import { Cooking } from './Cooking'
import { GardenDialog } from './Garden'
import { dishes, seeds, shelves } from './balance'
import { slots, type Slot, clothes, friends, gifts, isFood, items, residents, type Gift,
  type Item, type Move, type Resident, type Clothing } from './model'
import { Quantity } from './Quantity'
import { buyMany, life, remember, move, useRoom } from './store'

const panels = { shop: 'おみせ', presents: 'プレゼント', decorate: 'もようがえ', dress: 'きせかえ' }
type Panel = keyof typeof panels
const isGift = (item: Owned): item is Gift => item in gifts
type Category = keyof typeof shelves
const categories = Object.keys(shelves) as Category[]
const ingredients = [...new Set<Item>(['egg','milk','berry','banana','cherry',
  ...Object.values(dishes).flatMap(recipe => recipe.ingredients)])]

export function Room({ house, shop = false }: { house: Household, shop?: boolean }) {
  const { room: home, status, name: player } = useRoom()
  const { area, groups: locations } = house
  function travel(next: Area) {
    setSelected('tomori')
    setMessage('')
    setHappy(undefined)
    house.travel(next)
  }
  const room = { ...home, furniture: layout(home, area) }
  const dialog = useRef<HTMLDialogElement>(null)
  const [panel, setPanel] = useState<Panel>('shop')
  const [category, setCategory] = useState<Category>('presents')
  const [shelf, setShelf] = useState('')
  const [chosen, setSelected] = useState<Resident>('tomori')
  const [paused, setPaused] = useState(false)
  const [supplies, showSupplies] = useState(false)
  const [cooking, setCooking] = useState(false)
  const [pot, setPot] = useState<Pot>()
  const [quantity, setQuantity] = useState(1)
  const [purchase, setPurchase] = useState<Item>()
  const [present, setPresent] = useState<Gift>()
  const [placing, setPlacing] = useState<Piece>()
  const [happy, setHappy] = useState<Resident>()
  const [received, setReceived] = useState<Gift>()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const shopping = panel === 'shop'
  const groups = Object.entries(shelves[category]).map(([name, catalog]) => ({
    name,
    choices: (Object.keys(catalog) as Item[]).flatMap(item => shopping || category === 'dress' ? [item] : inventory(home,item)),
  })).filter(group => group.choices.length)
  if (shopping && category === 'presents') groups.unshift({ name:'ざいりょう', choices:ingredients })
  const current = groups.find(group => group.name === shelf) ?? groups[0]
  const choices = current?.choices ?? []
  const placed = Object.values(room.furniture)
  useEffect(() => {
    if (pot && (area !== 'garden' || !Object.values(layout(home, 'garden')).includes(pot))) setPot(undefined)
  }, [area, home, pot])

  function locationLabel(item: Piece) {
    const position = Object.entries(room.furniture).find(([,value]) => value === item)
    if (position) return <>{slots[position[0] as Slot]}<br/>うごかす</>
    const other = (Object.keys(areas) as Area[]).find(key => Object.values(layout(home,key)).includes(item))
    return other ? areas[other] + ' から' : 'おく'
  }
  const editing = !!(present || placing)
  const selected = locations[area].includes(chosen) ? chosen : 'tomori'

  const previous = useRef(locations)
  useEffect(() => {
    const gone = neighbors.find(who => previous.current[area].includes(who) && !guestRoom(locations, who))
    previous.current = locations
    if (gone) {
      setHappy(undefined)
      setMessage(residents[gone].name + 'は まちへ いったよ')
    }
  }, [locations, area])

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

  function cook() {
    clear()
    play('press')
    setCooking(true)
  }

  function wardrobeShelf() {
    const wearing = room.outfits?.[selected]
    const wardrobe = Object.entries(shelves.dress)
    const match = wardrobe.find(([, group]) => wearing && wearing in group)
      ?? wardrobe.find(([, group]) => (Object.keys(group) as Clothing[]).some(item => room.bag[item]))
    return match?.[0] ?? ''
  }

  function open(next: Panel, tab: Category = 'presents') {
    clear()
    play('press')
    if ((next === 'dress' || next === 'shop') && !friends.includes(selected)) setSelected('tomori')
    setPanel(next)
    setPaused(true)
    const section = next === 'shop' ? tab : next
    setShelf(next === 'dress' ? wardrobeShelf() : area === 'garden' && section === 'decorate' ? 'おにわ' : '')
    setCategory(section)
    dialog.current?.scrollTo(0, 0)
    if (!dialog.current?.open) dialog.current?.showModal()
  }

  useEffect(() => {
    if (shop) open('shop')
  }, [shop])

  function choose(item: Owned) {
    play('press')
    if (shopping || !room.bag[kind(item)]) {
      dialog.current?.scrollTo(0, 0)
      setQuantity(1)
      setPurchase(kind(item))
      return
    }
    if (!(item in clothes)) dialog.current?.close()
    if (isGift(item)) setPresent(item)
    else if (item in clothes) void commit({ action: 'dress', item: item as Clothing, target: selected })
    else setPlacing(item as Piece)
  }

  async function commit(command: Exclude<Move, { action: 'earn' | 'life' | 'ship' }>) {
    if (busy) return
    setBusy(true)
    const ok = command.action === 'buy' ? await buyMany(command,quantity) : await move(command)
    setBusy(false)
    if (shop && command.action === 'buy') {
      setPurchase(undefined)
      setMessage(ok ? items[command.item].name + 'を ' + quantity + 'こ かったよ！' : 'もういちど えらんでね')
      if (ok) play('coin')
      return
    }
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
      setMessage(giftResponse(room,command.target,command.item))
    } else if (command.action === 'dress') {
      setHappy(command.target)
      setMessage('にあうね！')
      const { target, item } = command
      if (item !== 'usual' && room.outfits?.[target] !== item &&
        friends.every(who => who === target || room.outfits?.[who] === item)) {
        trick('photo')
        void remember({ kind:'photo', ...snapshot(home,area), outfits:{ ...home.outfits, [target]:item } })
      }
    } else if (command.action === 'buy') {
      if (boughtClothes) setPanel('dress')
      else if (command.item in seeds) setMessage('はちに たねを まこう！')
      else if (isPot(command.item)) {
        travel('garden')
        setPlacing(nextPiece(home,command.item))
      } else setMessage(items[command.item].name + 'を かったよ！')
    } else {
      setMessage(command.target === 'bag' ? 'しまったよ！' : 'すてきだね！')
    }
  }

  function greet(who: Resident) {
    setSelected(who)
    if (present) return commit({ action: 'give', item: present, target: who })
    if (room.life?.looks?.[who]?.sleeping) void life({ op:'look', who, look:{ sleeping:false } })
    play('giggle')
    setHappy(undefined)
    const wish=careNeeds(room,who)
    setMessage(wish.hungry?gifts[wish.food].name+' たべたいな':wish.lonely?gifts[wish.gift].name+' ほしいな':'')
  }

  return <main className={shop ? 'town-shop' : 'room'} data-area={shop ? undefined : area} tabIndex={-1} aria-label={shop ? 'おみせ' : 'おへや'}>
    {!shop && <>
      <a className="round home" href="#/" aria-label="ホーム"><Icon name="home"/></a>
      <Wallet/>
      {!editing && <House area={area} travel={travel} wash={() => {
        void life({ op:'look', who:selected, look:{ clean:true, dirty:false, plaster:null } })
        play('pour')
        setMessage('ぴかぴか！')
      }}/>}
      {cooking && <Cooking room={room} close={() => setCooking(false)} give={dish => {
        setCooking(false)
        setPresent(dish)
      }}/>}
      {pot && area === 'garden' && placed.includes(pot) && <GardenDialog room={room} pot={pot}
        close={() => setPot(undefined)} shop={() => open('shop', 'seeds')}
        feedback={(text, item) => {
          setMessage(text)
          setHappy(item ? selected : undefined)
          setReceived(item)
        }}/>}
      <Stage invite={house.call} home={home} area={area} groups={locations} onMove={house.move}
        onCook={cook} onGarden={area === 'garden' ? setPot : undefined} room={room} player={player} selected={selected} busy={busy} paused={paused || !!pot || cooking}
        present={present} placing={placing} cheering={happy} received={received} message={message} onChoose={greet}
        onPlace={slot => placing && commit({ action: 'place', area, item: placing, target: slot })}/>
      <Album guests={locations[area]} area={area} onArea={travel} editing={editing}/>
      <nav className="room-actions" aria-label="おへやで あそぶ">
        {editing ? <>
          <button className="room-action" onClick={clear} disabled={busy}><Icon name="undo"/>やめる</button>
          {placing && placed.includes(placing) &&
            <button className="room-action mint" disabled={busy}
              onClick={() => commit({ action: 'place', area, item: placing, target: 'bag' })}>しまう</button>}
        </> : <>
          <GuestButton house={house} onInvite={who => {
            clear()
            house.call(who)
            setSelected(who)
          }}/>
          <button className="room-action pink" onClick={() => open('shop', area === 'garden' ? 'decorate' : 'presents')}><StoreIcon/>おみせ</button>
          <button className="room-action" onClick={() => open('presents')}><GiftIcon/>プレゼント</button>
          <button className="room-action sky" onClick={() => open('dress')}><ShirtIcon/>きせかえ</button>
          <button className="room-action mint" aria-label="もようがえ" onClick={() => open('decorate')}><Picture item="sofa"/>もようがえ</button>
        </>}
      </nav>
    </>}
    <dialog className="room-panel" ref={dialog} aria-labelledby="room-title"
      onClose={() => {
        setPaused(false)
        if (shop) location.replace('#/town')
      }}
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
      {shop && message && !purchase && <p role="status">{message}</p>}
      {purchase ? <div className="room-confirm">
        <Picture item={purchase} who={selected} paint='plain'/>
        <div>{items[purchase].name}</div>
        {Object.hasOwn(seeds,purchase) && <p>1つぶで {seeds[purchase as keyof typeof seeds].yield}こ とれるよ！</p>}
        {!(purchase in clothes) && <Quantity value={quantity} busy={busy} change={setQuantity}
          max={Math.min(99, Math.floor(room.coins / items[purchase].price))}/>}
        <div><Coin/>{items[purchase].price * quantity} で かう？</div>
        <div className="room-actions">
          <button className="room-action mint" disabled={busy} onClick={() => setPurchase(undefined)}>やめる</button>
          <button className="room-action" disabled={busy || room.coins < items[purchase].price * quantity}
            onClick={() => commit({ action: 'buy', item: purchase, target: String(items[purchase].price) })}>かう</button>
        </div>
      </div> : <>
        {shopping && <div className="room-tabs">
          {categories.map(tab => <button key={tab} aria-pressed={category === tab}
            onClick={() => { setCategory(tab); setShelf('') }}>{tab === 'seeds' ? 'たね' : tab === 'decorate' ? 'かぐ' : tab === 'dress' ? 'おようふく' : panels[tab]}</button>)}
        </div>}
        {panel === 'dress' && <div className="room-tabs">
          {friends.filter(who => who === 'tomori' || locations[area].includes(who)).map(who => <button key={who} aria-pressed={selected === who} onClick={() => setSelected(who)}>
            <Avatar who={who} outfit={room.outfits?.[who]}/><span>{displayName(who, player)}</span>
          </button>)}
        </div>}
        {groups.length > 1 && <div className="room-shelves" role="group" aria-label="しゅるい">
          {groups.map(group => <button key={group.name} aria-pressed={current === group}
            onClick={() => { play('press'); setShelf(group.name) }}>
            <Picture item={group.choices[0]} who={selected}/>{group.name}
          </button>)}
        </div>}
        {shopping && current?.name === 'ざいりょう' && <button className="room-action mint" onClick={() => showSupplies(true)}><GiftIcon/>こうじょうの ざいりょう</button>}
        <div className="room-catalog">
          {panel === 'dress' && <button className="room-item" aria-pressed={!room.outfits?.[selected]}
            disabled={busy} onClick={() => commit({ action: 'dress', item: 'usual', target: selected })}>
            <Avatar who={selected}/><span>いつもの</span><span>{room.outfits?.[selected] ? 'きる' : 'きてるよ'}</span>
          </button>}
          {choices.map(item => {
            const base = kind(item)
            const { name, price } = items[base]
            const count = room.bag[base] ?? 0
            const owned = item in clothes && !!count
            const priced = shopping || (!owned && panel === 'dress')
            const wearing = room.outfits?.[selected] === item
            return <button key={item} className="room-item" aria-pressed={panel === 'dress' ? wearing : undefined}
              disabled={busy || (shopping && owned) || (priced && price > room.coins)} onClick={() => choose(item)}>
              {panel === 'presents' ? <StockPicture item={item}/> :
                <Picture item={item} who={selected} paint={shopping ? 'plain' : undefined}/>}
              <span>{name}{shopping && !!count && !owned && ' × ' + count}
                {!shopping && category === 'decorate' && count > 1 && ' ' + (item.split('#')[1] ?? '1')}</span>
              <span>{shopping && owned ? 'もってる' : priced ? <><Coin/>{price}</>
                : isGift(item) ? (isFood(item) ? 'おなか' : 'しあわせ') + ' × ' + room.bag[item]
                : panel === 'dress' ? wearing ? 'きてるよ' : 'きる'
                : locationLabel(item as Piece)}</span>
            </button>
          })}
        </div>
        {!choices.length && <div className="room-empty">
          <p>{panel === 'decorate' ? 'おみせで かぐを えらぼう！' : 'ゲームで あつめよう！'}</p>
          <button className="room-action pink" onClick={() => open('shop', category)}><StoreIcon/>おみせ</button>
        </div>}
        {(shopping || panel === 'dress') && choices.some(item => items[kind(item)].price > room.coins && (!(item in clothes) || !room.bag[kind(item)])) &&
          <p>コインは ゲームで もらえるよ</p>}
        {shopping && status === 'local' && <small>このききに ほぞんずみ</small>}
      </>}
    </dialog>
    {supplies && <MaterialsDialog close={() => showSupplies(false)}/>}
  </main>
}
