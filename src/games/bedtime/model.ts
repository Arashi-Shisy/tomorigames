export const names = ['プリン', 'マフィン']
export const items = ['うさぎ', 'くま', 'ペンギン', 'おみず', 'オルゴール', 'でんき']
export const wants = ['ぬいぐるみ ほしい', 'おみず のみたい', 'おふとん かけて', 'もういっかい なでなでして']
export const stages = ['ぱっちり', 'ふわぁ〜', 'うとうと…', 'すぅ すぅ…']
export type Action = 'head' | 'belly' | 'feet' | 'cover' | 'uncover' | 'light' | 'toy' | 'water'
export type Child = {
  rest: number, covered: boolean, toys: number[], request: number, asked: boolean,
  reaction?: Action | 'wake' | 'surprise', until: number, taps: number, last: number,
  surprise: number, thank: boolean
}
export const fresh = (): Child => ({
  rest: 0, covered: false, toys: [], request: -1, asked: false,
  until: 0, taps: 0, last: 0, surprise: 0, thank: false,
})
export const stage = (c: Child) => Math.min(3, Math.floor(c.rest / 3))

function wake(c: Child, surprise = false): Child {
  return { ...fresh(), covered: c.covered, toys: c.toys, reaction: surprise ? 'surprise' : 'wake',
    until: surprise ? 2800 : 1500 }
}

// Time advances only while the bedroom is open and the reset dialog is closed.
export function tick(c: Child, ms: number): Child {
  if (c.surprise && c.surprise <= ms) return wake(c, true)
  if (!c.until && !c.surprise) return c
  const until = Math.max(0, c.until - ms)
  return { ...c, until, reaction: until ? c.reaction : undefined, thank: until > 0 && c.thank,
    surprise: Math.max(0, c.surprise - ms) }
}

export function care(child: Child, action: Action, item = 0, now = performance.now()): Child {
  const c: Child = { ...child, reaction: action, until: 1150, thank: false }
  if (action === 'cover' || action === 'uncover') c.covered = action === 'cover'
  if (action === 'toy') c.toys = [...c.toys, item]
  if (stage(c) === 3) {
    if (action === 'belly' || action === 'head' || action === 'feet') {
      c.taps = now - c.last < 1300 ? c.taps + 1 : 1
      c.last = now
      if (c.taps >= 4) return wake(c)
    }
    return c
  }
  const match = ['toy','water','cover','head'][c.request] === action
  if (match) {
    c.request = -1
    c.thank = true
  }
  if (action === 'head' || action === 'belly' || match) {
    c.rest++
    if (stage(c) === 3) {
      c.request = -1
      c.reaction = undefined
      c.thank = false
      if (Math.random() < .24) c.surprise = 3400
    } else if (!c.asked && c.rest >= 2 && (c.rest >= 5 || Math.random() < .45)) {
      const choices = c.covered ? [0,1,3] : [0,1,2,3]
      c.request = choices[Math.floor(Math.random() * choices.length)]
      c.asked = true
    }
  }
  return c
}
