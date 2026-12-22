import { useState, type CSSProperties } from 'react'
import { TapButton } from '../../TapButton'
import { speak } from '../../sound'
import { words, type Picture, type Numbers, type Pattern, type Letter } from './questions'

const art = import.meta.glob<string>('../../art/study/*.webp', { eager: true, import: 'default' })
const reused = import.meta.glob<string>('../../art/kindergarten/{star,bear,berry,rice,sunflower,blossom,tulip,lunch}.webp',
  { eager: true, import: 'default' })
const voices = import.meta.glob<string>('./voice/*.mp3', { eager: true, import: 'default' })

export function read(name: string) {
  void speak(voices['./voice/' + name + '.mp3'])
}

export function ImageWord({ picture }: { picture: Picture }) {
  const [failed, setFailed] = useState(false)
  const src = art['../../art/study/' + picture + '.webp'] ?? reused['../../art/kindergarten/' + picture + '.webp']
  return failed ? <span className="learn-fallback">{words[picture]}</span> :
    <img alt={words[picture]} draggable={false} src={src} onError={() => setFailed(true)}/>
}

export function Listen({ picture }: { picture: Picture }) {
  return <TapButton className="learn-listen" aria-label="ことばを きく" onTap={() => read(picture)}>
    <ImageWord picture={picture}/>
  </TapButton>
}

type Choice = Numbers | Pattern | Letter
type ChoiceProps = {
  question: Choice
  solved: boolean
  hint: boolean
  marked: number[]
  mark: (values: number[]) => void
  wrong?: string
  choose: (answer: string) => void
}

function NumberProblem({ task, marked, mark, hint, solved }: Omit<ChoiceProps, 'question' | 'choose'> & { task: Numbers }) {
  const { a, b, picture, kind, answer } = task
  const minus = kind === 'subtract'
  function group(start: number, size: number) {
    const across = size > (kind === 'add' ? 3 : 5) ? Math.ceil(size / 2) : size
    return <div className="learn-collection" style={{
      '--across': across, '--compact': kind === 'add' ? Math.ceil(size / 3) : Math.min(4, size),
    } as CSSProperties}>
      {Array.from({ length: size }, (_, j) => {
        const i = start + j
        const removed = minus && i >= a - b
        const number = hint || solved ? i + 1 : marked.indexOf(i) + 1
        const image = <ImageWord picture={picture}/>
        return removed ? <span className="learn-remove" key={i} aria-label="ひいた かず">{image}</span> :
          <TapButton key={i} aria-label={words[picture] + (number ? ' ' + number : '')} onTap={() => {
            if (!number) mark([...marked, i])
            read('n' + (number || marked.length + 1))
          }}>{image}{number > 0 && <b>{number}</b>}</TapButton>
      })}
    </div>
  }
  return <div className="learn-math">
    {kind !== 'count' && <div className="learn-equation">
      <span>{a}</span><span className={minus ? 'learn-minus' : ''}>{minus ? '−' : '+'}</span><span>{b}</span><span>=</span>
      <b>{solved ? answer : '?'}</b>
    </div>}
    <div className={'learn-sets' + (kind === 'add' ? ' learn-split' : '')}>
      {group(0, a)}
      {kind === 'add' && <><span>+</span>{group(a, b)}</>}
    </div>
  </div>
}

export function Choose(props: ChoiceProps) {
  const { question: q, hint, solved, wrong, choose } = props
  return <div className="learn-choose">
    {q.kind === 'letter' ?
      <div className="learn-letters">
        <Listen picture={q.picture}/>
        <div className="learn-spelling">{[...words[q.picture]].map((letter, i) =>
          <b key={i} className={q.gap === i ? 'learn-missing' : ''}>
            {i !== q.gap || solved || hint ? letter : '?'}
          </b>)}</div>
      </div>
      : q.kind === 'pattern' ?
        <div className="learn-pattern">
          {q.sequence.map((picture, i) =>
            <span key={i} className={hint && i % q.period === q.sequence.length % q.period ? 'learn-similar' : ''}>
              <ImageWord picture={picture}/>
            </span>)}
          <b className="learn-missing">{solved ? <ImageWord picture={q.answer as Picture}/> : '?'}</b>
        </div>
        : <NumberProblem {...props} task={q}/>}
    <div className="learn-options">
      {q.options.map(answer => {
        const label = q.kind === 'pattern' ? words[answer as Picture] : answer
        return <TapButton key={answer} aria-label={label} aria-disabled={solved}
          className={solved && answer === q.answer ? 'right' : answer === wrong ? 'retry' : ''}
          onTap={() => { if (!solved) choose(answer) }}>
          {q.kind === 'pattern' ? <ImageWord picture={answer as Picture}/> : answer}
        </TapButton>
      })}
    </div>
  </div>
}
