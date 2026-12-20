export const stages = [
  { name: 'リビング', props: ['カーテン', 'ソファ', 'うえきばち', 'はこ', 'おふとん'] },
  { name: 'こうえん', props: ['りんごの き', 'ベンチ', 'しげみ', 'バスケット', 'テント'] },
  { name: 'ようちえん', props: ['おうち', 'ほんだな', 'ピアノ', 'つみき', 'ボールかご'] },
]

export const friends = ['プリン', 'マフィン']
export type Point = { x: number, y: number }
// The floor is an equally valid hiding place, including in plain sight.
export type Place = number | Point
export type Mode = 'seek' | 'hide'
export type Phase = 'placing' | 'seeking' | 'looking' | 'found'
export interface Round {
  stage: number
  mode: Mode
  hider: number
  place: Place
  phase: Phase
  route: Place[]
  step: number
}

export function start(mode: Mode, stage: number, hider: number, previous?: Place): Round {
  const options = stages[stage].props.map((_, i) => i).filter(i => i !== previous)
  return {
    mode, stage, hider, route: [], step: 0,
    place: mode === 'hide' ? { x: 13, y: 84 } : options[Math.floor(Math.random() * options.length)],
    phase: mode === 'hide' ? 'placing' : 'seeking',
  }
}

export function lookFor(round: Round): Round {
  const { stage, place } = round
  const spots = stages[stage].props.map((_, i) => i).filter(i => i !== place)
  const route: Place[] = []
  while (route.length < 3) {
    const pick = Math.floor(Math.random() * spots.length)
    route.push(spots.splice(pick, 1)[0])
  }
  // Walk right up to the visible friend, then carry on looking elsewhere.
  if (typeof place !== 'number') route.splice(2, 0, place)
  route.push(place)
  return { ...round, route, phase: 'looking', step: 0 }
}

export function advance(round: Round): Round {
  if (round.phase !== 'looking') return round
  if (round.step === round.route.length - 1) return { ...round, phase: 'found' }
  return { ...round, step: round.step + 1 }
}

export function call(round: Round) {
  const name = friends[round.hider]
  switch (round.phase) {
    case 'placing': return name + 'を かくそう'
    case 'seeking': return name + 'は どこ？'
    case 'found': return 'みーつけた！'
    case 'looking': {
      if (round.step === round.route.length - 1) return 'あっ！'
      if (typeof round.route[round.step] !== 'number') return 'あれれ〜？'
      return ['ここかな〜？', 'いないな〜？', 'あれれ〜？', 'ここかな〜？'][round.step]
    }
  }
}
