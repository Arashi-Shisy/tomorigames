import { reward } from '../../room/store'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play, stopVoice } from '../../sound'
import { kinds, subjects, prompts, words, nextQuestion, type Course, type Mode, type Subject } from './questions'
import { Choose, read } from './Materials'
import { MazeBoard } from './MazeBoard'
import { Writing, filled, type Stroke } from './Writing'
import purin from '../../art/kindergarten/purin.webp'
import muffin from '../../art/kindergarten/muffin.webp'
import happyPurin from '../../art/kindergarten/purin-hi.webp'
import happyMuffin from '../../art/kindergarten/muffin-hi.webp'
import './study.css'

const tips: Record<Subject, [string, string]> = {
  count: ['えを おして かぞえよう', 'tap'],
  add: ['えを おして かぞえよう', 'tap'],
  subtract: ['ばつの ない えを かぞえよう', 'check'],
  maze: ['きいろに すすもう', 'move'],
  pattern: ['おなじ ならびを さがそう', 'group'],
  letter: ['えを おして きいてみよう', 'listen'],
  trace: ['おてほんを なぞってね', 'trace'],
}
const guidance: Record<Subject, string> = {
  add: 'えを おして かぞえよう',
  count: 'えを おして かぞえよう',
  subtract: 'ばつの ない えは いくつ？',
  maze: 'プリンを うごかそう',
  pattern: 'ならびを よくみてね',
  letter: 'えを おすと きけるよ',
  trace: 'えを おすと きけるよ',
}
const samples: Record<Mode, string> = {
  mix: '？', add: '2 + 1', subtract: '3 − 1', count: '123', trace: 'あ', letter: 'ね□', maze: '', pattern: '●▲●',
}
const modes: Mode[] = ['mix', ...kinds]
function Menu({ course, select, close }: {
  course: Course, select: (mode: Mode, advanced: boolean) => void, close: () => void
}) {
  const [advanced, level] = useState(course.advanced)
  return <>
    <h2 id="learn-modes">もんだいを えらぶ</h2>
    <div className="learn-level">
      {[false, true].map(hard => <TapButton key={String(hard)} aria-pressed={hard === advanced}
        onTap={() => { play('pat'); level(hard) }}>
        {hard ? 'ちょうせん' : 'やさしい'}
        <small>{hard ? '10まで ・ 3〜4もじ' : '5まで ・ 2もじ'}</small>
      </TapButton>)}
    </div>
    <div className="learn-genres">
      {modes.map(mode => <TapButton key={mode} aria-pressed={mode === course.mode}
        onTap={() => select(mode, advanced)}>
        <span aria-hidden="true" className={'sample-' + mode}>
          {mode === 'maze' ? <svg viewBox="0 0 52 40" fill="none" stroke="currentColor" strokeWidth="4">
            <path d="M2 14V3H49V25M50 34V38H2V24H14V12H28V26H39V13M26 27V38"/>
          </svg> : samples[mode]}
        </span>
        {mode === 'mix' ? 'いろいろ' : subjects[mode]}
      </TapButton>)}
    </div>
    <TapButton className="learn-small" onTap={close}>もどる</TapButton>
  </>
}

type Work = {
  solved: boolean
  message?: string
  hint: boolean
  wrong?: string
  strokes: Stroke[]
  hidden: boolean
  missing?: number
  trail: number[]
  marked: number[]
}
function blank(): Work {
  return { solved: false, hint: false, strokes: [], hidden: false, trail: [0], marked: [] }
}

let saved: { course: Course, work: Work } | undefined
export function Study() {
  const [course, setCourse] = useState(() => saved?.course ?? nextQuestion())
  const [work, setWork] = useState(() => saved?.work ?? blank())
  const [pageId, turn] = useState(0)
  const [menuOpen, showMenu] = useState(false)
  const menu = useRef<HTMLDialogElement>(null)
  const reset = useRef<HTMLDialogElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const q = course.question
  const { solved, hint } = work

  useEffect(() => { saved = { course, work } }, [course, work])
  useEffect(() => {
    const hush = () => { if (document.hidden) stopVoice() }
    document.addEventListener('visibilitychange', hush)
    return () => { stopVoice(); document.removeEventListener('visibilitychange', hush) }
  }, [])

  function patch(update: Partial<Work>) {
    setWork(prev => ({ ...prev, ...update }))
  }
  function openPage(next: Course) {
    turn(value => value + 1)
    setCourse(next)
    setWork(blank())
    read(next.question.kind)
    page.current?.focus({ preventScroll: true })
  }
  function finish(change: Partial<Work> = {}) {
    if (solved) return
    reward('study')
    const line = q.kind === 'trace' ? 'written' : q.kind === 'maze' ? 'goal' : Math.random() < .5 ? 'nice' : 'wow'
    patch({ ...change, solved: true, hint: false, missing: undefined, wrong: undefined,
      message: { written: 'かけたね！', goal: 'ゴール！', nice: 'せいかい！', wow: 'すごい！ そのとおり！' }[line] })
    play('win')
    read(line)
  }
  function help() {
    const [message, voice] = q.kind === 'subtract' && q.answer === '0'
      ? ['ひとつも ないときは 0 だよ', 'zero']
      : tips[q.kind]
    patch({ hint: true, message, hidden: false })
    read(voice)
  }
  function activity() {
    if (q.kind === 'trace') return <Writing picture={q.picture} hidden={work.hidden}
      strokes={work.strokes} missing={work.missing} solved={solved}
      toggle={() => patch({ hidden: !work.hidden })}
      update={strokes => patch({ strokes, missing: undefined, message: undefined })}
      check={() => {
        const missing = [...words[q.picture]].findIndex((_, i) => !filled(work.strokes, i))
        if (missing === -1) finish()
        else { patch({ missing, message: 'この ますにも かいてね' }); read('ink') }
      }}/>
    if (q.kind === 'maze') return <MazeBoard maze={q.maze} trail={work.trail} hint={hint} solved={solved}
      onMove={trail => {
        if (trail[trail.length - 1] === q.maze.paths.length - 1) finish({ trail })
        else patch({ trail, message: undefined, hint: false })
      }}
      blocked={() => { patch({ message: 'かべの ない ほうへ！' }); read('path') }}/>
    return <Choose question={q} solved={solved} hint={hint} wrong={work.wrong}
      marked={work.marked} mark={marked => patch({ marked, message: undefined })}
      choose={answer => {
        if (answer === q.answer) finish()
        else {
          patch({ wrong: answer, message: 'もういちど やってみよう' })
          read('retry')
        }
      }}/>
  }

  return <main className="learn" aria-label="おべんきょう" tabIndex={-1}>
    <TapButton className="round home" aria-label="ホーム"
      onTap={() => { play('press'); location.hash = '#/' }}><Icon name="home"/></TapButton>
    <header>
      <TapButton className="learn-menu-button" aria-label="もんだいを えらぶ" aria-haspopup="dialog"
        onTap={() => { stopVoice(); showMenu(true); menu.current?.showModal() }}>
        <span>{course.mode === 'mix' ? 'いろいろ' : 'しゅうちゅう'}</span><Icon name="next"/>
      </TapButton>
      <h1>{subjects[q.kind]}</h1>
    </header>
    <TapButton className="round reset" aria-label="このもんだいを やりなおす"
      onTap={() => { stopVoice(); reset.current?.showModal() }}><Icon name="reset"/></TapButton>
    <div className="learn-book" ref={page} tabIndex={-1} data-kind={q.kind}>
      <div className="learn-rings" aria-hidden="true"/>
      <TapButton className="learn-question" onTap={() => read(q.kind)} aria-label={prompts[q.kind] + ' もんだいを きく'}>
        <Icon name="sound"/>{prompts[q.kind]}
      </TapButton>
      <div className="learn-page" key={pageId}>
        {activity()}
      </div>
      {solved && <span className="learn-stamp" role="img" aria-label="はなまる"/>}
    </div>
    <footer>
      <div className={'learn-friends' + (solved ? ' happy' : '')}>
        <img src={solved ? happyPurin : purin} alt="プリン"/>
        <img src={solved ? happyMuffin : muffin} alt="マフィン"/>
      </div>
      <span className="learn-feedback" role="status">{work.message ?? guidance[q.kind]}</span>
      <TapButton className="learn-small" onTap={() => solved ? openPage(course) : help()}>
        {solved ? 'もういちど' : 'ヒント'}
      </TapButton>
      <TapButton className={'learn-small' + (solved ? ' primary' : '')}
        onTap={() => openPage(nextQuestion(course))}>{solved ? 'つぎへ' : 'パス'}<Icon name="next"/></TapButton>
    </footer>
    <dialog ref={menu} className="learn-menu" aria-labelledby="learn-modes" onClose={() => showMenu(false)}>
      {menuOpen && <Menu course={course} close={() => menu.current?.close()} select={(mode, advanced) => {
        menu.current?.close()
        if (course.mode !== mode || course.advanced !== advanced) openPage(nextQuestion(course, mode, advanced))
      }}/>}
    </dialog>
    <dialog ref={reset} aria-labelledby="learn-reset">
      <h2 id="learn-reset">この もんだいを やりなおす？</h2>
      <form method="dialog">
        <button autoFocus>つづける</button>
        <button onClick={() => openPage(course)}>やりなおす</button>
      </form>
    </dialog>
  </main>
}
