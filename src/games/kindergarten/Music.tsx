import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play } from '../../sound'
import { addNote, pupils, type Pupil } from './day'
import { Pupils, Room, type Lesson } from './Classroom'

const bars = [
  ['ド', '#ff8481', 262], ['レ', '#ffae56', 294], ['ミ', '#ffe45e', 330],
  ['ファ', '#b8e767', 349], ['ソ', '#65e2ba', 392], ['ラ', '#73cbff', 440],
  ['シ', '#b9a4ff', 494], ['ド', '#ff9ad2', 523],
] as const
const songs = { purin: [0, 1, 2, 0, 2, 0, 2], muffin: [0, 0, 4, 4, 5, 5, 4] }

export function Music(lesson: Lesson) {
  const { day, change } = lesson
  const [beat, setBeat] = useState<number>()
  const timers = useRef<number[]>([])
  const playing = beat !== undefined
  function stop() {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setBeat(undefined)
  }
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  function perform(id?: Pupil) {
    stop()
    const tune = id ? songs[id] : day.tune
    change({ tune })
    tune.forEach((note, i) => {
      timers.current.push(window.setTimeout(() => {
        setBeat(i)
        play('music', bars[note][2] * 2)
      }, i * 365))
    })
    timers.current.push(window.setTimeout(() => {
      setBeat(undefined)
      change({ tune }, { text: 'いっしょに ひけたね！', who: 'both', performed: true })
    }, tune.length * 365 + 120))
  }
  return <Room lesson={lesson}
    hint={playing ? 'せんせいの まねっこ！' : 'ひいてみて！ ふたりも ひけるよ'}
    tools={bars.map(([name, color, hz], i) =>
      <TapButton key={hz} className={'kg-key' + (playing && day.tune[beat] === i ? ' sounding' : '')}
        style={{ backgroundColor: color, height: (100 - i * 3) + '%' }} aria-label={i === 7 ? 'たかい ド' : name}
        onTap={() => {
          stop()
          play('music', hz * 2)
          change({ tune: addNote(day.tune, i) })
        }}>{name}</TapButton>)}>
    <Pupils lesson={lesson} onTap={perform} label={() => 'の おてほん'}
      active={playing ? pupils[beat % 2] : undefined}>
      <div className="kg-music">
        <div className="kg-notes" aria-live="polite">
          {day.tune.length === 0 && <span>すきな おとを おしてね</span>}
          {day.tune.map((n, i) => <b key={i} style={{ backgroundColor: bars[n][1] }}
            className={i === beat ? 'sounding' : ''}>{bars[n][0]}</b>)}
        </div>
        <TapButton className="kg-action" disabled={!day.tune.length} onTap={() => playing ? stop() : perform()}>
          {!playing && <Icon name="play"/>}{playing ? 'とめる' : 'まねっこ'}
        </TapButton>
        <TapButton className="kg-action" disabled={!day.tune.length}
          onTap={() => { stop(); change({ tune: [] }); play('pat') }}>けす</TapButton>
      </div>
    </Pupils>
  </Room>
}
