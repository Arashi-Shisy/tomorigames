import { useEffect, useState } from 'react'
import { Icon } from '../../Icon'
import { TapButton } from '../../TapButton'
import { play } from '../../sound'
import { counters, names, type Counter, type Pupil } from './day'
import { Picture, Pupils, Room, Tool, type Lesson } from './Classroom'

const numbers = ['いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう']

export function Counting(lesson: Lesson) {
  const { day, change, visit } = lesson
  const items = day.counters
  const [turn, setTurn] = useState<{ who: Pupil | 'both', index: number }>()
  const finished = turn && turn.index === items.length
  useEffect(() => {
    if (!turn) return
    if (finished) {
      play('win')
      return
    }
    play('music', 330 * 2 ** (turn.index / 8))
    const timer = window.setTimeout(() => setTurn({ ...turn, index: turn.index + 1 }), 600)
    return () => clearTimeout(timer)
  }, [turn, finished])

  function count(who: Pupil | 'both') {
    if (!items.length) {
      change({}, { text: 'すきな ものを ならべてね', who, sound: 'press' })
      return
    }
    change({})
    setTurn({ who, index: 0 })
  }
  function arrange(next: Counter[]) {
    setTurn(undefined)
    change({ counters: next }, { text: next.length ? 'だれに かぞえて もらう？' : 'ならべてね', sound: 'pat' })
  }
  const voice = turn?.who === 'both' ? 'ふたり' : turn ? names[turn.who] : ''
  const hint = !turn ? 'ならべて ふたりに きいてみよう'
    : voice + '「' + (finished ? 'ぜんぶで ' + turn.index + 'こ！' : numbers[turn.index] + '！') + '」'
  return <Room lesson={lesson} hint={hint} tools={<>
    {(Object.keys(counters) as Counter[]).map(item =>
      <Tool key={item} item={item} title={counters[item]} onTap={() => {
        if (items.length < numbers.length) arrange([...items, item])
        else count('both')
      }}/>)}
    <TapButton className="kg-action" disabled={!items.length}
      onTap={() => arrange(items.slice(0, -1))}><Icon name="undo"/>もどす</TapButton>
    <Tool item="hand" title="いくつ？" onTap={() => count('both')}/>
    <Tool item="hello" title="あさのかい" onTap={() => visit('hello')}/>
  </>}>
    <Pupils lesson={lesson} onTap={count} label={() => 'に きく'} active={turn?.who}>
      <div className="kg-board kg-numbers">
        {items.length === 0 && <span>いくつ あるかな？</span>}
        {items.map((item, i) => <span key={i} className={turn?.index === i || finished ? 'counted' : ''}>
          <Picture item={item} alt={counters[item]} fallback={counters[item]}/>
          {turn && turn.index >= i && <b>{i + 1}</b>}
        </span>)}
      </div>
    </Pupils>
  </Room>
}
