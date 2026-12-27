import { repeat } from '../../tricks'
import { reward } from '../../room/store'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play } from '../../sound'
import danceA from '../../art/danceA.webp'
import danceB from '../../art/danceB.webp'
import danceC from '../../art/danceC.webp'
import danceD from '../../art/danceD.webp'
import danceE from '../../art/danceE.webp'
import './dance.css'

// Each crop keeps both friends together on the same 680:420 stage.
const poses = [
  { call: 'ばんざい！', sheet: danceA, x: 20, y: 36 },
  { call: 'いない いない', sheet: danceC, x: 12, y: 31, width: 690 },
  { call: 'おほしさま！', sheet: danceE, x: 35, y: 34, width: 692 },
  { call: 'ほっぺに ぴっ', sheet: danceA, x: 812, y: 36 },
  { call: 'ては こしに', sheet: danceC, x: 793, y: 31, width: 690 },
  { call: 'かたあし あげて', sheet: danceA, x: 33, y: 553 },
  { call: 'けいれい！', sheet: danceD, x: 18, y: 32, width: 700 },
  { call: 'ひこうき！', sheet: danceB, x: 38, y: 32 },
  { call: 'ぎゅーっ', sheet: danceC, x: 24, y: 546, width: 687 },
  { call: 'こてんっ', sheet: danceA, x: 834, y: 553 },
  { call: 'にゃんにゃん', sheet: danceE, x: 807, y: 541 },
  { call: 'つよいぞ！', sheet: danceD, x: 36, y: 547, width: 697 },
  { call: 'おくちに て', sheet: danceE, x: 788, y: 40 },
  { call: 'てを ふって', sheet: danceB, x: 30, y: 553 },
  { call: 'かえるさん', sheet: danceD, x: 800, y: 47 },
  { call: 'おすわり', sheet: danceE, x: 31, y: 542 },
  { call: 'ねんね', sheet: danceB, x: 815, y: 32 },
  { call: 'ななめに ぴっ', sheet: danceC, x: 797, y: 539, width: 698 },
  { call: 'おてて ぱちん', sheet: danceB, x: 795, y: 553 },
  { call: 'おじぎ', sheet: danceD, x: 793, y: 557 },
]
function randomPose(previous = -1) {
  const choice = Math.floor(Math.random() * (poses.length - (previous < 0 ? 0 : 1)))
  return previous >= 0 && choice >= previous ? choice + 1 : choice
}
let current = randomPose()

export function Dance() {
  const [index, setIndex] = useState(current)
  const [next, setNext] = useState(() => randomPose(current))
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const spin = useRef(repeat('dance', 4))
  const pose = poses[index]
  const scale = 680 / (pose.width ?? 680)

  useEffect(() => {
    if (!loaded) return
    const timer = window.setTimeout(() => setReady(true), 550)
    return () => window.clearTimeout(timer)
  }, [loaded])

  function show(next: number) {
    if (index === next && !failed) return
    setReady(false)
    setLoaded(false)
    setFailed(false)
    current = next
    setIndex(next)
    setNext(randomPose(next))
  }

  return <main className="dance" tabIndex={-1} aria-label="プリンとダンス">
    <link rel="preload" as="image" href={poses[next].sheet}/>
    <h1 className="dance-call" aria-live="polite">
      <svg viewBox="0 0 440 130" preserveAspectRatio="none" aria-hidden="true">
        <path fill="#fffbee" d="M44 101C-10 103-12 35 43 33Q54-2 105 17Q130-7 165 12Q198-9 232 13Q257-7 299 13Q353-1 372 23C432 6 467 90 391 100Q374 133 328 114Q286 139 252 116Q218 138 176 118Q133 136 102 113Q60 130 44 101Z"/>
        <path d="M30 56l15 4m-10 18 13-5m362-17-15 4m10 18-13-5" stroke="#ffbf13" strokeWidth="7" strokeLinecap="round"/>
      </svg>
      {pose.call}
    </h1>
    {failed ? <button className="retry" onClick={() => show(index)}>えを よみなおす</button> :
      <button key={index} onClick={spin.current} aria-label="ふたりに タッチ" className={'dancers' + (loaded ? ' posed' : '')}>
        <img src={pose.sheet} alt={'プリンと マフィンが ' + pose.call}
          style={{ width: 1536 * scale / 680 * 100 + '%',
            left: -pose.x * scale / 680 * 100 + '%', top: -pose.y * scale / 420 * 100 + '%' }}
          draggable={false} onLoad={() => setLoaded(true)} onError={() => setFailed(true)}/>
      </button>}
    <TapButton className="dance-done" aria-disabled={!ready} tabIndex={ready ? 0 : -1}
      onTap={() => {
        if (!ready || dialog.current?.open) return
        play('win')
        reward('dance')
        show(next)
      }}>できたよ</TapButton>
    <a className="round home" href="#/" aria-label="ホーム" onClick={() => play('press')}><Icon name="home"/></a>
    <button className="round reset" aria-label="やりなおす" onClick={() => dialog.current?.showModal()}>
      <Icon name="reset"/>
    </button>
    <dialog ref={dialog} aria-labelledby="reset-dance">
      <h2 id="reset-dance">あたらしく はじめる？</h2>
      <form method="dialog">
        <button autoFocus>つづける</button>
        <button onClick={() => show(next)}>はじめから</button>
      </form>
    </dialog>
  </main>
}
