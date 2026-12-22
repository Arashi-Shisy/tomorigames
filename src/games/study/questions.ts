import { makeMaze, type Maze } from './maze.ts'

export const subjects = {
  add: 'たしざん', subtract: 'ひきざん', count: 'かずかぞえ', trace: 'ひらがな',
  letter: 'ことば', maze: 'めいろ', pattern: 'ならびかた',
}
export type Subject = keyof typeof subjects
export type Mode = 'mix' | Subject
export const kinds = Object.keys(subjects) as Subject[]
export const prompts: Record<Subject, string> = {
  add: 'あわせて いくつ？', subtract: 'のこりは いくつ？', count: 'ぜんぶで いくつ？',
  trace: 'ゆびで かいてみよう', letter: 'かくれた もじは どれ？',
  maze: 'マフィンの ところまで！', pattern: 'つぎに くるのは どれ？',
}
export const words = {
  dog: 'いぬ',
  cat: 'ねこ',
  crab: 'かに',
  squirrel: 'りす',
  shoe: 'くつ',
  umbrella: 'かさ',
  boat: 'ふね',
  chair: 'いす',
  peach: 'もも',
  pear: 'なし',
  sushi: 'すし',
  persimmon: 'かき',
  octopus: 'たこ',
  ant: 'あり',
  elephant: 'ぞう',
  bird: 'とり',
  apple: 'りんご',
  melon: 'すいか',
  banana: 'ばなな',
  egg: 'たまご',
  giraffe: 'きりん',
  rabbit: 'うさぎ',
  fish: 'さかな',
  tanuki: 'たぬき',
  car: 'くるま',
  clock: 'とけい',
  piano: 'ぴあの',
  scissors: 'はさみ',
  tomato: 'とまと',
  carrot: 'にんじん',
  radish: 'だいこん',
  plane: 'ひこうき',
  bear: 'くま',
  star: 'ほし',
  tulip: 'はな',
  berry: 'いちご',
  rice: 'おにぎり',
  sunflower: 'ひまわり',
  blossom: 'さくら',
  lunch: 'べんとう',
}
export type Picture = keyof typeof words
export const pictures = Object.keys(words) as Picture[]

type Choices = { options: string[], answer: string }
export type Numbers = Choices & { kind: 'add' | 'subtract' | 'count', a: number, b: number, picture: Picture }
export type Pattern = Choices & { kind: 'pattern', sequence: Picture[], period: number }
export type Letter = Choices & { kind: 'letter', picture: Picture, gap: number }
export type Question = Numbers | Pattern | Letter | { kind: 'trace', picture: Picture } | { kind: 'maze', maze: Maze }

function pick<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)]
}

export function shuffle<T>(source: T[]) {
  const list = [...source]
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const item = list[i]
    list[i] = list[j]
    list[j] = item
  }
  return list
}

function choices(answer: string, pool: string[]): Choices {
  const others = shuffle(pool.filter(value => value !== answer)).slice(0, 2)
  return { answer, options: shuffle([...others, answer]) }
}

function numbers(kind: Numbers['kind'], advanced: boolean, previous?: Numbers): Numbers {
  const high = advanced ? 10 : 5
  const low = advanced ? 6 : kind === 'add' ? 2 : 1
  const totals = Array.from({ length: high - low + 1 }, (_, i) => low + i)
  const total = pick(totals.filter(n => n !== (kind === 'add' ? Number(previous?.answer) : previous?.a)))
  const b = kind === 'count' ? 0 : 1 + Math.floor(Math.random() * (kind === 'add' ? total - 1 : total))
  const a = kind === 'add' ? total - b : total
  const answer = kind === 'subtract' ? total - b : total
  const min = kind === 'subtract' ? 0 : 1
  const pool = Array.from({ length: high + 1 }, (_, i) => i)
    .filter(n => n >= min && Math.abs(n - answer) <= 3)
  return { kind, picture: pick(pictures), a, b, ...choices(String(answer), pool.map(String)) }
}

function pattern(advanced: boolean): Pattern {
  const items = shuffle(pictures).slice(0, 3)
  const unit = advanced ? pick([[0, 1, 2], [0, 1, 1], [0, 0, 1], [0, 1, 0]]) : [0, 1]
  const length = advanced ? 6 : 5
  const sequence = Array.from({ length }, (_, i) => items[unit[i % unit.length]])
  const answer = items[unit[length % unit.length]]
  return { kind: 'pattern', period: unit.length, sequence, options: shuffle(items), answer }
}

export type Course = {
  mode: Mode
  advanced: boolean
  queue: Subject[]
  wordsLeft: Picture[]
  previous: Partial<Record<Subject, Question>>
  question: Question
}

function take<T>(list: T[], pool: T[], last?: T) {
  if (!list.length) {
    list.push(...shuffle(pool))
    if (list[0] === last) list.push(list.shift()!)
  }
  return list.shift()!
}

export function nextQuestion(course?: Course, mode: Mode = course?.mode ?? 'mix', advanced = course?.advanced ?? false): Course {
  const queue = mode === 'mix' && course?.mode === mode ? [...course.queue] : []
  const kind = mode === 'mix' ? take(queue, kinds, course?.question.kind) : mode
  const wordsLeft = course?.advanced === advanced ? [...course.wordsLeft] : []
  const previous = course?.previous ?? {}
  const last = previous[kind]
  let question: Question
  switch (kind) {
    case 'maze':
      question = { kind, maze: makeMaze(advanced) }
      break
    case 'trace':
    case 'letter': {
      const pool = pictures.filter(key => (words[key].length > 2) === advanced)
      const picture = take(wordsLeft, pool, last && 'picture' in last ? last.picture : undefined)
      const word = words[picture]
      if (kind === 'trace') question = { kind, picture }
      else {
        const gap = advanced ? Math.floor(Math.random() * word.length) : 0
        const alphabet = Array.from(new Set(Object.values(words).join('')))
        question = { kind, picture, gap, ...choices(word[gap], alphabet) }
      }
      break
    }
    case 'pattern':
      question = pattern(advanced)
      break
    default:
      question = numbers(kind, advanced, last && 'a' in last ? last : undefined)
  }
  return { mode, advanced, queue, wordsLeft, previous: { ...previous, [kind]: question }, question }
}
