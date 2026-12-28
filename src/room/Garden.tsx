import { kind } from './copies'
import { useEffect, useRef, useState } from 'react'
import potArt from '../art/kindergarten/pot.webp'
import sprout from '../art/kindergarten/sprout.webp'
import bud from '../art/kindergarten/bud.webp'
import sunflower from '../art/kindergarten/sunflower.webp'
import tulip from '../art/kindergarten/tulip.webp'
import can from '../art/kindergarten/can.webp'
import { play } from '../sound'
import { Picture, StoreIcon } from './Art'
import { seeds } from './balance'
import { gardenStep, type Crop, type Gardening, type Pot, type Seed } from './life'
import { items, slots, type Gift, type Room, type Slot } from './model'
import { life } from './store'

const labels = { sow: 'たねまき', water: 'みずやり', wait: 'そだってるよ', harvest: 'しゅうかく' }

function useGrowth(crop?: Crop) {
  const [now, setNow] = useState(Date.now)
  const step = gardenStep(crop, now)
  useEffect(() => {
    if (step !== 'wait') return
    const tick = () => setNow(Date.now())
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [step, crop?.readyAt])
  return { step, seconds: crop ? Math.ceil((crop.readyAt - now) / 1000) : 0 }
}

function Plant({ crop, ready }: { crop?: Crop, ready: boolean }) {
  const item = crop && seeds[crop.seed].crop
  const fruit = ready && (item === 'berry' || item === 'cherry')
  const src = ready && item === 'sunflower' ? sunflower : ready && item === 'tulip' ? tulip
    : !crop?.watered ? potArt : crop.watered === 1 || fruit ? sprout : bud
  return <span className="garden-plant" aria-hidden="true">
    <img src={src} alt="" draggable={false}/>
    {fruit && <Picture item={item}/>}
    {crop?.watered === 0 && <svg viewBox="0 0 100 100" fill="#ffe29c" stroke="currentColor">
      <ellipse cx="42" cy="44" rx="4" ry="2"/><ellipse cx="54" cy="41" rx="3" ry="2"/>
    </svg>}
  </span>
}

export function GardenPot({ slot, pot, crop, disabled, open }: {
  slot: Slot, pot: Pot, crop?: Crop, disabled: boolean, open: (pot: Pot) => void
}) {
  const { step, seconds } = useGrowth(crop)
  const label = step === 'wait' ? Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') : labels[step]
  return <button className="room-spot garden-spot" data-at={slot} disabled={disabled}
    aria-label={slots[slot] + 'の ' + items[crop ? seeds[crop.seed].crop : kind(pot)].name + ' ' + label}
    onClick={() => { play('press'); open(pot) }}>
    <Plant crop={crop} ready={step === 'harvest'}/>
    <b data-step={step}>{step === 'water' && <img src={can} alt=""/>}{label}</b>
  </button>
}

export function GardenDialog({ room, pot, close, shop, feedback }: {
  room: Room, pot: Pot, close: () => void, shop: () => void, feedback: (message: string, item?: Gift) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const crop = room.life?.crops?.[pot]
  const { step, seconds } = useGrowth(crop)
  const available = (Object.keys(seeds) as Seed[]).filter(seed => room.bag[seed])
  useEffect(() => { dialog.current?.showModal() }, [])

  async function tend(change: Gardening) {
    if (busy) return
    setBusy(true)
    const ok = await life(change)
    setBusy(false)
    if (!ok) {
      close()
      feedback('もういちど えらんでね')
      return
    }
    play(change.op === 'water' ? 'pour' : 'win')
    if (change.op === 'sow') return
    close()
    const item = seeds[change.seed].crop
    if (change.op === 'harvest') feedback(seeds[change.seed].yield + 'こ とれたよ！', item)
    else feedback('おおきく なあれ！')
  }

  return <dialog ref={dialog} className="room-panel garden-panel" aria-labelledby="garden-title"
    onCancel={event => { if (busy) event.preventDefault() }} onClose={close}>
    <header><h2 id="garden-title">{crop ? items[seeds[crop.seed].crop].name : 'たねまき'}</h2>
      <button className="round" disabled={busy} aria-label="とじる" onClick={close}>×</button>
    </header>
    <Plant crop={crop} ready={step === 'harvest'}/>
    {!crop ? <>
      <p>{available.length ? 'どの たねを まく？' : 'おみせで たねを かおう！'}</p>
      <div className="room-catalog">
        {available.map(seed => <button className="room-item" key={seed} disabled={busy}
          onClick={() => tend({ op: 'sow', pot, seed })}>
          <Picture item={seed}/><span>{seeds[seed].name} × {room.bag[seed]}</span><span>まく（{seeds[seed].yield}こ とれるよ）</span>
        </button>)}
      </div>
      <button className="room-action pink" disabled={busy} onClick={() => { close(); shop() }}>
        <StoreIcon/>たねを かう</button>
    </> : step === 'wait' ? <p>あと {seconds >= 60 && Math.floor(seconds / 60) + '分'}{seconds % 60}びょうで {crop.watered === 1 ? 'みずやり' : 'しゅうかく'}</p>
      : (step === 'water' || step === 'harvest') && <>
        <p>{step === 'harvest' ? seeds[crop.seed].yield + 'こ プレゼントに はいるよ！' : crop.watered ? 'もういちど おみずを あげよう' : 'おみずを あげよう'}</p>
        <button className="room-action" disabled={busy}
          onClick={() => tend({ op: step, pot, seed: crop.seed, at: Date.now() })}>
          {step === 'water' ? <img src={can} alt=""/> : <Picture item={seeds[crop.seed].crop}/>}{labels[step]}
        </button>
      </>}
  </dialog>
}
