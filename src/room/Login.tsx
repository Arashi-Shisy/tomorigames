import { useEffect, useState, type FormEvent } from 'react'
import { Icon } from '../Icon'
import { play } from '../sound'
import logo from '../art/logo.webp'
import { firstPlayer, playerName } from './sync'
import { login, rememberedPlayer, switchPlayer, useRoom } from './store'
import './login.css'

export function Login({ town }: { town: boolean }) {
  const [remembered] = useState(rememberedPlayer)
  const [value, setValue] = useState(remembered || firstPlayer)
  const [busy, setBusy] = useState(!!remembered)
  const [error, setError] = useState('')

  async function enter(name: string) {
    setBusy(true)
    try {
      await login(name)
      if (location.hash === '#/login') location.replace('#/')
    } catch {
      setError('もういちど おしてね')
      setBusy(false)
    }
  }

  useEffect(() => {
    if (remembered) void enter(remembered)
  }, [remembered])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const name = playerName(value)
    if (!name) {
      setError('おなまえを いれてね')
      return
    }
    play('press')
    void enter(name)
  }

  if (town) return null
  return <main className="cover welcome" tabIndex={-1}>
    <a className="parent-link" href="#/parent">保護者の方へ</a>
    <a className="login-town" href="#/">まちへ もどる</a>
    <h1><img src={logo} alt="ともりGames"/></h1>
    <div className="host dog" role="img" aria-label="てをふる プリン"/>
    <div className="host hamster" role="img" aria-label="つみきに のった マフィン"/>
    <form className="name-card" onSubmit={submit} aria-busy={busy}>
      <label htmlFor="player-name">おなまえをおしえてね</label>
      <input id="player-name" value={value} maxLength={20} autoComplete="off" enterKeyHint="go"
        disabled={busy} onFocus={event => event.currentTarget.select()}
        onChange={event => { setValue(event.target.value); setError('') }}/>
      {error && <div role="alert">{error}</div>}
      <button type="submit" className="room-action" disabled={busy}>
        {!busy && <Icon name="play"/>}{busy ? 'まってね' : 'あそぶ'}
      </button>
    </form>
  </main>
}

export function PlayerButton() {
  const { name } = useRoom()
  if (!name) return <a className="player-button" href="#/login">おなまえ</a>
  return <button className="player-button" onClick={switchPlayer}
    aria-label={name + ' おなまえを かえる'}>
    <svg viewBox="0 0 32 32" aria-hidden="true" stroke="currentColor" strokeWidth="3" fill="#ffde63">
      <circle cx="16" cy="9" r="6.5"/>
      <path d="M4 27c0-13 24-13 24 0q0 2-3 2H7q-3 0-3-2Z"/>
    </svg>
    <span>{name}</span>
    <Icon name="next"/>
  </button>
}
