import { InvestmentScreen } from './room/InvestmentScreen'
import { CareAlerts } from './room/CareAlerts'
import { EconomyBoard } from './room/EconomyBoard'
import { BuiltPlace } from './room/BuiltPlace'
import { useGuests } from './room/useGuests'
import { Park } from './room/Park'
import { Town } from './Town'
import { TrickShow } from './TrickShow'
import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Icon } from './Icon'
import { play, setSound } from './sound'
import { SnowPlay } from './games/snow/SnowPlay'
import { PuddingFactory } from './games/pudding/PuddingShop'
import { Dance } from './games/dance/Dance'
import { Doctor } from './games/doctor/Doctor'
import { Market } from './room/MarketScreen'
import { startDay } from './room/townLife'
import { guestRoom, neighbors } from './room/guests'
import { residents } from './room/model'
import './games/hide/hide.css'
import { BathPlay } from './games/bath/BathPlay'
import { Bedtime } from './games/bedtime/Bedtime'
import { Blocks } from './games/blocks/Blocks'
import { Kindergarten } from './games/kindergarten/Kindergarten'
import { MealTimer } from './games/meal/MealTimer'
import mealCover from './art/meal/cover.webp'
import { Shoot } from './games/shoot/Shoot'
import shootCover from './art/shootCover.webp'
import { Study } from './games/study/Study'
import { Factory } from './games/factory/Factory'
import factoryCover from './art/factory/cover.webp'
import { PaintDefs } from './games/workshop/Art'
import { Workshop } from './games/workshop/Workshop'
import workshopCover from './art/workshop.jpg'
import { Sorting } from './games/sorting/Sorting'
import sortingCover from './art/sorting/cover.webp'
import kindergartenCover from './art/kindergarten/cover.webp'
import blocksCover from './art/blocks/cover.webp'
import bedtimeCover from './art/bedtime/cover.webp'
import bathCover from './art/bathCover.webp'
import doctorCover from './art/doctorCover.webp'
import danceCover from './art/danceCover.webp'
import puddingCover from './art/puddingCover.webp'
import cover from './art/cover.webp'
import logo from './art/logo.webp'
import './styles/tokens.css'
import { syncRoom, usePlayer } from './room/store'
import { Login, PlayerButton } from './room/Login'
import { RoomLink, RewardNotice } from './room/Art'
import { Room } from './room/Room'
import './room/room.css'

const Parent = lazy(() => import('./room/Parent'))
const games = [
  { id: 'snow', title: 'ゆきあそび', cover, Screen: SnowPlay },
  { id: 'pudding', title: 'プリンこうじょう', cover: puddingCover, Screen: PuddingFactory },
  { id: 'dance', title: 'プリンとダンス', cover: danceCover, Screen: Dance },
  { id: 'doctor', title: 'おいしゃさん', cover: doctorCover, Screen: Doctor },
  { id: 'bath', title: 'おふろあそび', cover: bathCover, Screen: BathPlay },
  { id: 'bedtime', title: 'ねかしつけ', cover: bedtimeCover, Screen: Bedtime },
  { id: 'blocks', title: 'ぶろっく', cover: blocksCover, Screen: Blocks },
  { id: 'kindergarten', title: 'ようちえん', cover: kindergartenCover, Screen: Kindergarten },
  { id: 'meal', title: 'ごはんタイマー', cover: mealCover, Screen: MealTimer },
  { id: 'shoot', title: 'うちゅうまとあて', cover: shootCover, Screen: Shoot },
  { id: 'factory', title: 'おかしこうじょう', cover: factoryCover, Screen: Factory },
  { id: 'workshop', title: 'かぐこうじょう', cover: workshopCover, Screen: Workshop },
  { id: 'sorting', title: 'おにもつしわけ', cover: sortingCover, Screen: Sorting },
]

function currentRoute() {
  if (location.hash === '#/delivery') return '#/town'
  if (location.hash === '#/hide' || location.hash.startsWith('#/hide/')) return '#/room'
  return location.hash === '#/restaurant' ? '#/sorting' : location.hash
}

function App() {
  const player = usePlayer()
  const house = useGuests()
  const [day, updateDay] = useState(() => startDay(Date.now()))
  useEffect(() => { updateDay(startDay(Date.now())) }, [player])
  const visitors = (id:string) => day.filter(person => person.stop.id === id && !person.walk &&
    !guestRoom(house.groups,person.who)).map(person => person.who)
  const [route, setRoute] = useState(currentRoute)
  const [sound, changeSound] = useState(true)
  const [page, setPage] = useState(() => Math.max(0, games.findIndex(item => route === '#/' + item.id)))
  const game = games.find(item => route === '#/' + item.id)
  const entry = games[page]
  const recipient = neighbors.find(who => route === '#/visit/' + who)
  const market = route === '#/market' || !!recipient
  const study = route === '#/study'
  const built=route.startsWith('#/built/'), planning=route==='#/economy'||route.startsWith('#/economy/')
  const investing=route==='#/investments'
  const town = !investing && !built && !planning && !market && !study && !game && !['#/park', '#/parent', '#/room', '#/shop', '#/games'].includes(route) && (route !== '#/login' || !!player)
  useEffect(() => {
    const onRoute = () => {
      const next = currentRoute()
      setRoute(next)
      if (['', '#/', '#/room', '#/shop', '#/town', '#/market', '#/park', '#/pudding', '#/economy', '#/investments'].includes(next) || next.startsWith('#/visit/')) void syncRoom()
      const index = games.findIndex(item => next === '#/' + item.id)
      if (index >= 0) setPage(index)
    }
    window.addEventListener('hashchange', onRoute)
    return () => window.removeEventListener('hashchange', onRoute)
  }, [])
  useEffect(() => {
    const titles: Record<string,string> = {
      '#/investments':'コインと おたから', '#/economy':'まちの けいかく', '#/park':'こうえん', '#/room':'おへや', '#/shop':'おみせ', '#/study':'おべんきょう', '#/market':'じぶんの おみせ',
    }
    const title = town ? 'みんなの まち'
      : route === '#/parent' ? '保護者の方へ'
      : !player ? 'おなまえをおしえてね'
      : recipient ? residents[recipient].name + 'の いえ'
      : titles[route] ?? game?.title
    document.title = title ? title + ' ｜ ともりGames' : 'ともりGames'
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
  }, [game, route, player, town, recipient])

  return <>
    {!player && route !== '#/parent' && <Login town={town}/>}
    {town ? <Town house={house} day={day} updateDay={updateDay}/> : route === '#/parent' ? <Suspense fallback={<main>読み込み中</main>}><Parent/></Suspense> :
      !player ? null : investing ? <InvestmentScreen/> : planning ? <EconomyBoard key={'plan-'+route} initial={route.split('/')[2]}/> : built ? <BuiltPlace key={'built-'+route} id={route.slice(8)} visitors={visitors(route.slice(2))}/> : route === '#/park' ? <Park key={player} visitors={visitors('park')}/> : market ? <Market key={recipient ?? 'market'} recipient={recipient} visitors={visitors('market')}/> : study ? <Study/> : game ? <game.Screen /> :
      route === '#/room' || route === '#/shop' ? <Room house={house} shop={route === '#/shop'}/> :
      <main className="cover" tabIndex={-1}>
        <h1><img src={logo} alt="ともりGames"/></h1>
        <RoomLink/>
        <PlayerButton/>
        <div className="host dog" role="img" aria-label="てをふる プリン"/>
        <div className="host hamster" role="img" aria-label="つみきに のった マフィン"/>
        {games.length > 1 && [-1,1].map(delta =>
          <button key={delta} className={'round turn ' + (delta < 0 ? 'prev' : 'next')}
            aria-label={delta < 0 ? 'まえへ' : 'つぎへ'}
            onClick={() => {
              play('press')
              setPage((page + delta + games.length) % games.length)
            }}><Icon name="next"/></button>)}
        <a className="start" href={'#/' + entry.id} onClick={() => play('press')}>
          <img src={entry.cover} alt=""/>
          <span><Icon name="play"/>{entry.title}</span>
        </a>
      </main>}
    <CareAlerts route={route}/>
    <PaintDefs/>
    <TrickShow key={route}/>
    <RewardNotice playing={!!game || study || route === '#/room'}/>
    <button className="round sound" aria-pressed={sound} aria-label="おと"
      title={sound ? 'おとを けす' : 'おとを だす'} onClick={() => {
        setSound(!sound)
        changeSound(!sound)
        if (!sound) play('press')
      }}><Icon name={sound ? 'sound' : 'muted'}/></button>
  </>
}

createRoot(document.getElementById('root')!).render(<App />)
