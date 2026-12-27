import { takeProject } from '../../room/projects'
import { reward } from '../../room/store'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../Icon'
import { play } from '../../sound'
import { TapButton } from '../../TapButton'
import { activities, names, newDay, pupils, record, schedule, type Day } from './day'
import { Picture, Pupils, Room, Tool, type Lesson } from './Classroom'
import { Lunch, Morning, Nap } from './Care'
import { Garden, Playground } from './Outside'
import { Art, Drawing } from './Art'
import { Music } from './Music'
import { Counting } from './Counting'
import './kindergarten.css'

const lessons = { hello: Morning, lunch: Lunch, nap: Nap, play: Playground, garden: Garden, draw: Drawing, music: Music }
const photos = import.meta.glob<string>('../../art/blocks/*-{muffin,purin}.webp', { eager: true, import: 'default' })
const messages = { pilot: 'おそらの おさんぽ', space: 'うちゅうりょこう', royal: 'おしろの パーティー' }
function Goodbye({ lesson, tomorrow }: { lesson: Lesson, tomorrow: () => void }) {
  const { day, visit, change } = lesson
  const [photo, show] = useState(day.opened)
  const full = day.stickers.length === schedule.length - 1
  return <Room lesson={lesson} hint={photo ? 'せんせい、ありがとう！' : full ? 'シールが ぜんぶ そろったよ！' : 'きょうの おもいで'}
    tools={<>
      <Tool item={photo ? 'draw' : 'heart'} title={photo ? 'おもいで' : 'プレゼント'} onTap={() => {
        if (!photo) change({ opened: true }, { who: 'both', text: 'せんせい、ありがとう！', sound: 'win' })
        else change({})
        show(!photo)
      }}/>
      <TapButton className="kg-action" onTap={tomorrow}>また あした<Icon name="next"/></TapButton>
    </>}>
    <Pupils lesson={lesson} label={() => 'に さようなら'} onTap={id =>
      change({}, { who: id, text: names[id] + '「また あした！」', sound: 'giggle' })}>
      {photo ? <div className={'kg-photo kg-' + day.present}>
        <div>{pupils.map(id => <img key={id} alt={names[id]} draggable={false}
          src={photos['../../art/blocks/' + day.present + '-' + id + '.webp']}/>)}</div>
        <span>{messages[day.present]}</span>
      </div> : <div className="kg-book">
        <div className="kg-page">
          {day.art.length ? <Art strokes={day.art}/> : <Picture item="draw"/>}
        </div>
        <div className="kg-stickers">
          {schedule.filter(item => item !== 'bye').map(item =>
            <TapButton key={item} className={day.stickers.includes(item) ? 'earned' : ''}
              aria-label={activities[item] + (day.stickers.includes(item) ? ' できた' : ' で あそぶ')}
              onTap={() => visit(item)}><Picture item={item} fallback={activities[item]}/></TapButton>)}
          {full && <Picture item="blossom" alt="はなまる"/>}
        </div>
      </div>}
    </Pupils>
  </Room>
}

let saved: Day | undefined

export function Kindergarten() {
  const [day, setDay] = useState<Day>(() => {
    const work = takeProject('drawing')
    const day = saved ?? newDay()
    return work ? { ...day, scene: 'draw', art: work.strokes, counting: false } : day
  })
  const [reply, respond] = useState<Lesson['reply']>()
  const [reset, setReset] = useState(false)
  const [session, setSession] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { saved = day }, [day])
  useEffect(() => {
    if (!reply) return
    const timer = window.setTimeout(() => respond(undefined), 1750)
    return () => clearTimeout(timer)
  }, [reply])

  const lesson: Lesson = {
    day, reply,
    visit(scene) {
      if (scene === day.scene && !day.counting) return
      respond(undefined)
      setDay({ ...day, scene, counting: false })
      play('press')
    },
    change(patch, feedback) {
      const next = record(day, patch, feedback?.performed)
      if (next.stickers.length > day.stickers.length) reward('kindergarten', feedback?.who ?? 'both')
      if (feedback?.sound) play(feedback.sound)
      else if (next.stickers.length > day.stickers.length) play('coin')
      respond(feedback)
      setDay(next)
    },
  }
  function confirm(restart: boolean) {
    setReset(restart)
    dialog.current?.showModal()
  }
  const Scene = day.scene === 'bye' ? null : day.counting ? Counting : lessons[day.scene]
  return <main className="kg" aria-label="ようちえん" tabIndex={-1} data-scene={day.scene}
    data-dark={day.scene === 'nap' && day.dark}>
    {day.art.length > 0 && ['hello', 'lunch', 'nap'].includes(day.scene) &&
      <div className="kg-display"><Art strokes={day.art}/></div>}
    <TapButton className="round home" aria-label="ホーム" onTap={() => { play('press'); location.hash = '#/' }}>
      <Icon name="home"/>
    </TapButton>
    <TapButton className="round reset" aria-label="やりなおす" onTap={() => confirm(true)}>
      <Icon name="reset"/>
    </TapButton>
    {Scene ? <Scene key={session} {...lesson}/> : <Goodbye lesson={lesson} tomorrow={() => confirm(false)}/>}
    <nav className="kg-shelf" aria-label="あそびを えらぶ">
      {schedule.map(item =>
        <TapButton key={item} aria-current={day.scene === item ? 'true' : undefined}
          aria-label={activities[item]} onTap={() => lesson.visit(item)}>
          <Picture item={item}/><span>{activities[item]}</span>
          {day.stickers.includes(item) && <Picture className="kg-done" item="blossom" alt="できた"/>}
        </TapButton>)}
    </nav>
    <dialog ref={dialog} aria-labelledby="kg-reset">
      <h2 id="kg-reset">{reset ? 'さいしょから あそぶ？' : 'あたらしい いちにちに する？'}</h2>
      <p>きょうの えと シールは きえるよ</p>
      <form method="dialog">
        <button autoFocus>つづける</button>
        <button onClick={() => {
          respond(undefined)
          setSession(value => value + 1)
          setDay(newDay(day.present))
          play('bell')
        }}>{reset ? 'はじめから' : 'また あした'}</button>
      </form>
    </dialog>
  </main>
}
