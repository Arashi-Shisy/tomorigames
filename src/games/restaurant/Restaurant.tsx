import { reward } from '../../room/store'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../Icon'
import { play } from '../../sound'
import { conditions, hints, keys, labels, menus, modes, newParty, serve,
  type Condition, type Food, type Guest, type Item, type Mode, type Party, type Rules } from './rules'
import rabbit from '../../art/restaurant/rabbit.webp'
import rabbitHappy from '../../art/restaurant/rabbit-happy.webp'
import monkey from '../../art/restaurant/monkey.webp'
import monkeyHappy from '../../art/restaurant/monkey-happy.webp'
import cat from '../../art/restaurant/cat.webp'
import catHappy from '../../art/restaurant/cat-happy.webp'
import banana from '../../art/restaurant/banana.webp'
import carrot from '../../art/restaurant/carrot.webp'
import fish from '../../art/restaurant/fish.webp'
import juice from '../../art/restaurant/juice.webp'
import cake from '../../art/restaurant/cake.webp'
import hungry from '../../art/restaurant/hungry.webp'
import hot from '../../art/restaurant/hot.webp'
import birthday from '../../art/restaurant/birthday.webp'
import robot from '../../art/restaurant/robot.webp'
import table from '../../art/restaurant/table.webp'
import plate from '../../art/factory/plate.webp'
import star from '../../art/kindergarten/star.webp'
import heart from '../../art/kindergarten/heart.webp'
import flower from '../../art/kindergarten/blossom.webp'
import rice from '../../art/kindergarten/rice.webp'
import pudding from '../../art/kindergarten/pudding.webp'
import sushi from '../../art/study/sushi.webp'
import apple from '../../art/study/apple.webp'
import peach from '../../art/study/peach.webp'
import ice from '../../art/factory/ice.webp'
import macaron from '../../art/factory/macaron.webp'
import donut from '../../art/factory/donut.webp'
import cookie from '../../art/factory/cookie.webp'
import waffle from '../../art/factory/waffle.webp'
import berry from '../../art/factory/berry.webp'
import { answer, decision, nextGuest, service } from './branch'
import './restaurant.css'
import './paths.css'

const images = {
  rabbit, monkey, cat, carrot, banana, fish, juice, cake, hungry, hot, birthday,
  star, heart, flower, rice, pudding, sushi, apple, peach, ice, macaron, donut, cookie, waffle, berry,
}
const smiles = { rabbit: rabbitHappy, monkey: monkeyHappy, cat: catHappy }
const action = { hungry: 'ふたつ', hot: 'ジュース', birthday: 'ケーキ' }
const invitations = { orders: 'ちゅうもんを みてね', repair: 'ひとつ なおそう', free: 'おきゃくさんを よぼう' }
const plan = (party: Party) => ({ ...party, turn: 0, step: -1, results: [] as boolean[], single: false })
let saved = plan(newParty('orders'))

function Arrow() {
  return <svg className="cafe-arrow" aria-hidden="true" viewBox="0 0 40 40">
    <path d="M5 20H34M23 9l11 11-11 11" stroke="currentColor" strokeWidth="7"
      strokeLinejoin="round" strokeLinecap="round" fill="none"/>
  </svg>
}

function Tray({ items, served }: {items: Item[], served: boolean}) {
  return <div className="cafe-tray" role="img" aria-label={'はいぜん ' + (items.map(item => labels[item]).join('、') || 'からっぽ')}>
    {served && <img className="cafe-plate" src={plate} alt=""/>}
    <div className="cafe-items">
      {items.map((item, index) => <img key={index} src={images[item]} alt={labels[item]}/>)}
    </div>
  </div>
}


function Ticket({ guest, result, preview, onTap }: {
  guest: Guest, result?: boolean, preview?: Item[], onTap: () => void
}) {
  const { animal, badge, signs, wants } = guest
  const items = preview ?? wants
  const description = [animal, badge, ...signs, ...items].map(name => labels[name]).join('、')
  return <button className="cafe-ticket" onClick={onTap}
    aria-label={(preview ? 'おきゃくさんを かえる ' : 'ひとりに はこぶ ') + description}>
    <span className="cafe-request">
      {!items.length ? 'えらぶ' : items.map((item, i) => <img key={i} src={images[item]} alt={labels[item]}/>)}
    </span>
    <img className="cafe-portrait" src={result ? smiles[animal] : images[animal]} alt={labels[animal]}/>
    <img className="cafe-pin" src={images[badge]} alt={labels[badge]}/>
    <span className="cafe-flags">{signs.map(sign => <img key={sign} src={images[sign]} alt={labels[sign]}/>)}</span>
    <span className="cafe-test">{preview ? '＋' : result === undefined ? <Icon name="play"/> : result ? '♥' : '？'}</span>
  </button>
}

function Invite({ guest, change }: { guest: Guest, change: (guest: Guest) => void }) {
  return <div className="cafe-invite">
    {(['animal', 'badge'] as const).map(basis =>
      <div key={basis}>{keys[basis].map(value => <button key={value} aria-pressed={guest[basis] === value}
        onClick={() => change({ ...guest, [basis]: value })}><img src={images[value]} alt={labels[value]}/></button>)}</div>)}
    <div>{conditions.map(sign => <button key={sign} aria-pressed={guest.signs.includes(sign)}
      onClick={() => change({ ...guest, signs: guest.signs.includes(sign)
        ? guest.signs.filter(s => s !== sign) : [...guest.signs, sign] })}>
      <img src={images[sign]} alt={labels[sign]}/>
    </button>)}</div>
  </div>
}

let savedService = service()
let startWithPaths = true

function Paths({ showModes }: { showModes: () => void }) {
  const [game, setGame] = useState(savedService)
  const [hint, setHint] = useState(false)
  const { guest, byBadge, test, actual, yes, no } = decision(game)
  const { served, turn, guests, second } = game
  const matches = test === actual
  const last = turn === guests.length - 1
  const subject = byBadge ? 'しるしは ' : ''
  const suffix = byBadge ? '' : 'さん'
  const compared = subject + labels[actual] + suffix + ' だね'
  const reason = labels[test] + suffix + (matches ? ' だから ' : ' じゃないから ')
  const question = subject + labels[test] + suffix + ' かな？'

  function update(next: typeof game) {
    savedService = next
    setGame(next)
    setHint(false)
  }

  function choose(value: boolean) {
    if (served || savedService !== game) return
    const next = answer(game, value)
    if (next === game) {
      play('pat')
      setHint(true)
      return
    }
    play(next.served ? 'win' : 'bell')
    if (last && next.served) void reward('restaurant')
    update(next)
  }

  return <>
    <section className="cafe-room" aria-label="おきゃくさん">
      <button className="cafe-mode" aria-haspopup="dialog" onClick={showModes}>みちえらび<Icon name="next"/></button>
      {served ? <button className="path-next" onClick={() => {
        play('bell')
        update(nextGuest(game))
      }}>{last ? 'つぎの ルール' : 'つぎの こ'}<Icon name="next"/></button> : <div className="path-line" aria-label="おきゃくさんの じゅんばん">
        {guests.map((g, i) => <span key={i} aria-current={turn === i ? 'step' : undefined}>
          <img src={i < turn ? smiles[g.animal] : images[g.animal]} alt={labels[g.animal]}/>
        </span>)}
      </div>}
      <div className={'cafe-friends' + (served ? ' glad' : '')}>
        <div className="cafe-purin" role="img" aria-label="プリン"/>
        <button className="cafe-muffin" aria-label="マフィンの ヒント" aria-pressed={hint}
          disabled={!!served} onClick={() => { play('press'); setHint(!hint) }}>{!served && <span>？</span>}</button>
      </div>
      <div className="path-guest" key={turn}>
        <img src={served ? smiles[guest.animal] : images[guest.animal]} alt={labels[guest.animal]}/>
        {game.round % 3 !== 0 && <img className="path-mark" data-focus={byBadge} src={images[guest.badge]} alt={labels[guest.badge]}/>}
      </div>
      <img className="path-table" src={table} alt=""/>
      <img className="path-robot" data-serve={!!served} src={robot} alt="てんいんロボット"/>
      {served && <Tray items={[served]} served/>}
    </section>
    <section className="path-board" aria-label="みちを えらぶ">
      <div className="path-guide" role="status">
        {served ? reason + labels[served] + '！' : hint ? compared :
          second ? labels[game.animal] + 'さんじゃないね。つぎは しるし！' :
          byBadge ? 'しるしを みてね' : 'おきゃくさんを みてね'}
      </div>
      <div className="path-question" aria-live="polite">
        <img src={images[test]} alt=""/>
        {question}
      </div>
      <svg className="path-fork" viewBox="0 0 600 68" preserveAspectRatio="none" aria-hidden="true">
        {[true, false].map(value => <path key={String(value)} d="M300 0V12Q300 25 282 25H28Q10 25 10 42V58M0 46L10 60L20 46"
          transform={value ? undefined : 'translate(600) scale(-1 1)'}
          stroke={served && value === matches ? '#236138' : 'currentColor'} strokeWidth="7" fill="none"
          strokeLinecap="round" strokeLinejoin="round"/>)}
      </svg>
      <div className="path-choices" role="group" aria-label={question}>
        {[true, false].map(value => {
          const dish = value ? yes : no
          const lit = (hint || !!served) && matches === value
          return <button key={String(value)} className="path-choice" data-lit={lit} disabled={!!served}
            onClick={() => choose(value)}>
            <span>{value ? 'はい' : 'いいえ'}</span>
            <Arrow/>
            <span><img src={images[dish ?? guest.badge]} alt=""/>{dish ? labels[dish] : 'しるしを みる'}</span>
          </button>
        })}
      </div>
    </section>
  </>
}

export function Restaurant() {
  const [paths, setPaths] = useState(startWithPaths)
  const [open, setOpen] = useState(false)
  const [pathKey, setPathKey] = useState(0)
  function switchPaths(enabled: boolean) {
    startWithPaths = enabled
    setPaths(enabled)
    setOpen(false)
    if (enabled) {
      savedService = service()
      setPathKey(k => k + 1)
    }
  }
  const [game, setGame] = useState(saved)
  const [hint, setHint] = useState(false)
  const [panel, setPanel] = useState<'modes' | 'reset' | number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const { rules, turn, step, guests, menu, mode, results, single } = game
  const free = mode === 'free'
  const planning = step < 0
  const solved = !free && results.filter(Boolean).length === guests.length
  const guest = guests[turn]
  const { animal, badge, signs, wants } = guest
  const guide = hint && !free ? hints(guests) : null
  const { steps, items, happy } = serve(guest, rules)
  const preparing = steps[step - 1]
  const carrying = step === steps.length + 1
  const served = step === steps.length + 2
  const moving = carrying || served
  const active = preparing?.rule
  const pleased = served && happy
  const visible = preparing?.items ?? (moving ? items : [])
  const duration = served ? 1550 : carrying ? 900 : step === 0 ? 580 : 680
  const running = !paths && open && panel === null
  const used = (condition: Condition) => active === condition ||
    (moving && rules.extras[condition] && signs.includes(condition))

  useEffect(() => { saved = game }, [game])

  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => {
      if (served) {
        const next = results.slice()
        next[turn] = happy
        if (single || turn === guests.length - 1) {
          setOpen(false)
          setGame({ ...plan(game), results: next })
        } else {
          play('bell')
          setGame({ ...game, results: next, turn: turn + 1, step: 0 })
        }
      } else {
        if (carrying && happy) reward('restaurant')
        if (carrying) play(happy ? 'win' : 'pat')
        else if (step < steps.length) play('music', 440 + 90 * step)
        setGame({ ...game, step: step + 1 })
      }
    }, duration)
    return () => window.clearTimeout(timer)
  }, [running, game, duration, served, carrying, happy, steps.length, step, turn, guests, results, single])

  function edit(rules: Rules) {
    play('press')
    setGame({ ...plan(game), rules })
  }

  function choose(index: number, food: Food) {
    const meals = rules.meals.slice()
    meals[index] = meals[index] === food ? null : food
    edit({ ...rules, meals })
  }

  function toggle(condition: Condition) {
    edit({ ...rules, extras: { ...rules.extras, [condition]: !rules.extras[condition] } })
  }

  function next(nextMode: Mode) {
    play('bell')
    switchPaths(false)
    setHint(false)
    setGame(plan(newParty(nextMode, menu)))
  }

  function run() {
    if (solved && planning) return next(mode)
    play(open ? 'press' : 'bell')
    setHint(false)
    if (planning) setGame({ ...plan(game), step: 0 })
    setOpen(!open)
  }

  function show(value: NonNullable<typeof panel>) {
    setPanel(value)
    dialog.current?.showModal()
  }

  function visit(index: number) {
    if (free) return show(index)
    play('bell')
    setHint(false)
    setGame({ ...game, turn: index, step: 0, single: true })
    setOpen(true)
  }

  return <main className={paths ? 'cafe cafe-paths' : 'cafe' + (running ? ' cafe-running' : '') + (planning ? ' cafe-planning' : '')}
    tabIndex={-1} aria-label="レストラン">
    <a className="round home" href="#/" aria-label="ホーム" onClick={() => play('press')}><Icon name="home"/></a>
    <button className="round reset" aria-label="やりなおす" onClick={() => show('reset')}><Icon name="reset"/></button>
    {paths ? <Paths key={pathKey} showModes={() => show('modes')}/> : <>
    <section className="cafe-room" aria-label="おみせ">
      <button className="cafe-mode" aria-haspopup="dialog" onClick={() => show('modes')}>
        {labels[mode]}<Icon name="next"/>
      </button>
      <button className="cafe-open" onClick={run}>
        {open ? <svg viewBox="0 0 40 40" stroke="currentColor" strokeWidth="9" aria-hidden="true">
          <path d="M12 4v32M28 4v32"/></svg> : <Icon name="play"/>}
        {open ? 'とめる' : !planning ? 'つづき' : solved ? 'つぎへ' : results.length ? 'もういちど' : 'かいてん'}
      </button>
      <div className={'cafe-friends' + (pleased || solved ? ' glad' : moving ? ' curious' : '')}>
        <div className="cafe-purin" role="img" aria-label="プリン"/>
        <button className="cafe-muffin" aria-label={free ? 'メニューを かえる' : 'マフィンの ヒント'} aria-pressed={hint}
          onClick={() => {
            if (free) show('modes')
            else { play('press'); setHint(!hint) }
          }}><span>{free ? '↻' : '？'}</span></button>
      </div>

      {!planning && !open && <button className="cafe-back" onClick={() => setGame(plan(game))}>なおす</button>}
      {planning ? <>
        <button className="cafe-deal" aria-label="ほかの くみあわせ" onClick={() => next(mode)}>
          <Icon name="next"/>
        </button>
        <div className="cafe-basis">
          {(['animal','badge'] as const).map(kind => <button key={kind} aria-pressed={rules.basis === kind}
            className={guide?.basis === kind && rules.basis !== kind ? 'suggest' : ''}
            onClick={() => { if (rules.basis !== kind) edit({ ...rules, basis: kind }) }}>
            <img src={kind === 'animal' ? rabbit : star} alt=""/>{kind === 'animal' ? 'どうぶつ' : 'しるし'}
          </button>)}
        </div>
        <div className="cafe-party" aria-label={invitations[mode]}>
          {guests.map((g, i) => <Ticket guest={g} key={i} preview={free ? serve(g, rules).items : undefined}
            result={results[i]} onTap={() => visit(i)}/>)}
        </div>
      </> : <>
        <div key={turn} className={'cafe-customer' + (served ? happy ? ' glad' : ' wonder' : '')}>
          <img className="cafe-animal" src={pleased ? smiles[animal] : images[animal]} alt={labels[animal]}/>
          <img className="cafe-pin" src={images[badge]} alt={labels[badge]}/>
          <div className="cafe-order">
            {free ? 'おまかせ' : wants.map((item, i) =>
              <img key={i} src={images[item]} alt={'たべたいもの ' + labels[item]}/>)}
            {served && <span aria-hidden="true">{happy ? '♥' : '？'}</span>}
          </div>
          <div className="cafe-signs">
            {signs.map(sign => <img key={sign} className={used(sign) ? 'lit' : ''}
              src={images[sign]} alt={labels[sign]}/>)}
          </div>
          <img className="cafe-table" src={table} alt=""/>
        </div>
        <div className={'cafe-bot' + (moving ? ' walking' : '')}>
          <img src={robot} alt="てんいんロボット"/>
          {!served && <Tray items={visible} served={false}/>}
        </div>
        {served && <Tray items={visible} served/>}
      </>}
    </section>

    <div className="cafe-book">
      <section className="cafe-page" aria-label="りょうりを きめる">
        {keys[rules.basis].map((who, index) => <div className={'cafe-meal' + (active === who || (moving && who === guest[rules.basis]) ? ' lit' : '')}
          key={who} role="group" aria-label={labels[who]}>
          <img src={images[who]} alt={labels[who]}/>
          <Arrow/>
          {menus[menu].map(food => <button key={food} disabled={open}
            className={guide?.basis === rules.basis && guide.meals[index] === food && rules.meals[index] !== food ? 'suggest' : ''}
            aria-label={labels[who] + 'に ' + labels[food]} aria-pressed={rules.meals[index] === food}
            onClick={() => choose(index, food)}><img src={images[food]} alt={labels[food]}/></button>)}
        </div>)}
      </section>
      <section className="cafe-page" aria-label="ルールを たす">
        {conditions.map(condition => <button key={condition}
          className={'cafe-extra' + (used(condition) ? ' lit' : '') +
            (guide && guide.extras[condition] !== rules.extras[condition] ? ' suggest' : '')}
          disabled={open} role="switch" aria-checked={rules.extras[condition]}
          aria-label={labels[condition] + 'なら ' + action[condition]} onClick={() => toggle(condition)}>
          <span><img src={images[condition]} alt=""/>{labels[condition]}</span>
          <Arrow/>
          {condition === 'hungry'
            ? <span className="cafe-double"><img src={plate} alt=""/><img src={plate} alt="ふたつ"/></span>
            : <img src={condition === 'hot' ? juice : cake} alt={action[condition]}/>}
          <span className="cafe-toggle"/>
        </button>)}
      </section>
    </div>

    <div role="status" className="cafe-live">
      {planning ? solved ? 'みんな にっこり！' : invitations[mode] :
        [labels[animal], labels[badge], ...signs.map(sign => labels[sign]), ...visible.map(item => labels[item]),
          served ? happy ? 'ありがとう！' : 'もういちど みてね' : ''].join(' ')}
    </div>
    </>}
    <dialog ref={dialog} aria-labelledby="cafe-title" onClose={() => setPanel(null)}>
      <h2 id="cafe-title">{panel === 'reset' ? 'はじめから あそぶ？' : panel === 'modes' ? 'なにして あそぶ？' : 'だれを よぶ？'}</h2>
      {panel === 'modes' && <div className="cafe-modes">
        <button onClick={() => { switchPaths(true); dialog.current?.close() }}>
          <img src={carrot} alt=""/><span>みちえらび<small>はい？ いいえ？</small></span><Icon name="next"/>
        </button>
        {modes.map(m => <button key={m} onClick={() => { next(m); dialog.current?.close() }}>
          <img src={{ orders: rabbit, repair: robot, free: pudding }[m]} alt=""/>
          <span>{labels[m]}<small>{invitations[m]}</small></span>
          <Icon name="next"/>
        </button>)}
        {!paths && free && <div className="cafe-menus">{menus.map((kit, index) =>
          <button key={index} aria-label={kit.map(food => labels[food]).join('、')} aria-pressed={menu === index}
            onClick={() => {
              setOpen(false)
              setGame({ ...plan(game), menu: index, rules: { ...rules, meals: rules.meals.map(food =>
                food ? kit[menus[menu].findIndex(f => f === food)] : null) } })
              dialog.current?.close()
            }}><img src={images[kit[0]]} alt={labels[kit[0]]}/></button>)}</div>}
      </div>}
      {typeof panel === 'number' && <Invite guest={guests[panel]} change={g => {
        play('press')
        setGame({ ...plan(game), guests: guests.map((v, i) => i === panel ? g : v) })
      }}/>}
      <form method="dialog">
        <button>{typeof panel === 'number' ? 'よぶ' : 'もどる'}</button>
        {panel === 'reset' && <button onClick={() => {
          if (paths) {
            switchPaths(true)
            return
          }
          setOpen(false)
          setGame(plan(newParty('orders')))
          setHint(false)
        }}>はじめから</button>}
      </form>
    </dialog>
  </main>
}
