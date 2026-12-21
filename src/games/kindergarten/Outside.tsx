import { useState } from 'react'
import { TapButton } from '../../TapButton'
import { flowers, giveFlower, names, water, type Pupil } from './day'
import { Picture, Pupils, Room, Tool, type Lesson } from './Classroom'

export function Garden(lesson: Lesson) {
  const { day, change } = lesson
  const [chosen, select] = useState<number>()
  const [wet, setWet] = useState<number>()
  function give(i: number, id: Pupil) {
    select(undefined)
    change(giveFlower(day, i, id), { who: id, text: names[id] + 'に おはなの バッジ！', sound: 'win' })
  }
  function pour(i: number) {
    const pots = water(day.pots, i)
    select(undefined)
    setWet(i)
    change({ pots }, pots[i] === 3
      ? { who: 'both', text: flowers[i].name + 'が さいたよ！', sound: 'win' }
      : { text: pots[i] === 1 ? 'めが でたよ！' : 'つぼみだ！ あと すこし', sound: 'pour' })
  }
  const hint = chosen !== undefined ? 'だれに プレゼントする？'
    : day.pots.includes(3) ? 'さいた おはなを わたそう' : 'はちを おして おみずを あげよう'
  return <Room lesson={lesson} hint={hint} tools={<>
    <Tool item="can" title="みずやり" selected={chosen === undefined} onTap={() => {
      const i = day.pots.findIndex(stage => stage < 3)
      if (i === -1) change({}, { text: 'おはなを ふたりに どうぞ！' })
      else pour(i)
    }}/>
    <Tool item="heart" title="いっしょに" onTap={() => {
      const pots = day.pots.map(stage => Math.min(3, stage + 1))
      select(undefined)
      setWet(undefined)
      change({ pots }, { who: 'both', text: pots.every(stage => stage === 3) ? 'おはな いっぱい！' : 'おおきく なあれ！', sound: 'pour' })
    }}/>
  </>}>
    <Pupils lesson={lesson} onTap={id => {
      const i = chosen ?? day.pots.indexOf(3)
      if (i >= 0) give(i, id)
      else pour(id === 'purin' ? 0 : 2)
    }} label={() => day.pots.includes(3) ? 'に はなを あげる' : 'と みずやり'}>
      <div className="kg-pots">{day.pots.map((stage, i) =>
        <div key={i}>
          {lesson.reply && (wet === i || wet === undefined) && lesson.reply.sound === 'pour' &&
            <Picture key={stage} item="can" className="kg-pour"/>}
          <Tool item={['pot', 'sprout', 'bud', flowers[i].plant][stage]}
            title={stage === 3 ? flowers[i].name : ['たね', 'ふたば', 'つぼみ'][stage]}
            selected={chosen === i} dragItem={flowers[i].badge}
            onTap={() => {
              if (stage !== 3) pour(i)
              else { select(i === chosen ? undefined : i); change({}) }
            }} onGive={stage === 3 ? id => give(i, id) : undefined}/>
        </div>)}</div>
    </Pupils>
  </Room>
}

export function Playground(lesson: Lesson) {
  const { day, change } = lesson
  const [round, setRound] = useState(0)
  function pass(id: Pupil) {
    setRound(round + 1)
    change({ catcher: id }, { text: names[id] + '、キャッチ！', who: id, sound: 'throw', performed: true })
  }
  function pop(index: number) {
    const bubbles = day.bubbles.filter(i => i !== index)
    change({ bubbles }, { text: bubbles.length ? 'ぱちん！' : 'ぜんぶ はじけたね！',
      sound: bubbles.length ? 'splash' : 'win', who: bubbles.length ? index % 2 ? 'purin' : 'muffin' : 'both', performed: true })
  }
  return <Room lesson={lesson} hint={day.bubbles.length ? 'シャボンだまを タッチ！' : 'ボールを なげてね！'}
    tools={<>
      <Tool item="play" title="なげる" onTap={() => pass(day.catcher === 'purin' ? 'muffin' : 'purin')} onGive={pass}/>
      <Tool item="bubble" title="シャボンだま" onTap={() => change({ bubbles: [0, 1, 2, 3, 4, 5] },
        { text: 'ふわふわ！ さわってみて', sound: 'splash' })}/>
    </>}>
    <Pupils lesson={lesson} onTap={pass} label={() => 'に なげる'}/>
    {day.catcher && <div key={round} className={'kg-ball to-' + day.catcher}>
      <Picture item="play"/>
    </div>}
    <div className="kg-bubbles">
      {day.bubbles.map(i => <TapButton key={i} style={{ gridArea: (Math.floor(i / 3) + 1) + '/' + (i % 3 + 1) }}
        aria-label="シャボンだまを わる" onTap={() => pop(i)}>
        <Picture item="bubble" fallback="あわ"/>
      </TapButton>)}
    </div>
  </Room>
}
