import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Icon } from './Icon'
import { play, setSound } from './sound'
import { SnowPlay } from './games/snow/SnowPlay'
import cover from './art/cover.webp'
import logo from './art/logo.webp'
import './styles/tokens.css'

const games = [
  { id: 'snow', title: 'ゆきあそび', cover, Screen: SnowPlay },
]

function App() {
  const [route, setRoute] = useState(location.hash)
  const [sound, changeSound] = useState(true)
  const [page, setPage] = useState(0)
  const game = games.find(item => route === '#/' + item.id)
  const entry = games[page]
  useEffect(() => {
    const onRoute = () => setRoute(location.hash)
    window.addEventListener('hashchange', onRoute)
    return () => window.removeEventListener('hashchange', onRoute)
  }, [])
  useEffect(() => {
    document.title = game ? game.title + ' ｜ ともりGames' : 'ともりGames'
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
  }, [game])

  return <>
    {game ? <game.Screen /> :
      <main className="cover" tabIndex={-1}>
        <h1><img src={logo} alt="ともりGames"/></h1>
        <div className="host dog" role="img" aria-label="てをふる プリン"/>
        <div className="host hamster" role="img" aria-label="つみきに のった マフィン"/>
        {games.length > 1 && [-1,1].map(delta =>
          <button key={delta} className={'round turn ' + (delta < 0 ? 'prev' : 'next')}
            aria-label={delta < 0 ? 'まえへ' : 'つぎへ'}
            onClick={() => setPage((page + delta + games.length) % games.length)}><Icon name="next"/></button>)}
        <a className="start" href={'#/' + entry.id} onClick={() => play('press')}>
          <img src={entry.cover} alt=""/>
          <span><Icon name="play"/>{entry.title}</span>
        </a>
      </main>}
    <button className="round sound" aria-pressed={sound} aria-label="おと"
      title={sound ? 'おとを けす' : 'おとを だす'} onClick={() => {
        setSound(!sound)
        changeSound(!sound)
        if (!sound) play('press')
      }}><Icon name={sound ? 'sound' : 'muted'}/></button>
  </>
}

createRoot(document.getElementById('root')!).render(<App />)
