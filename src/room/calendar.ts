import type { Gift } from './model.ts'

export const surprises = {
  visitor: ['うさぎさんが きたよ！','rabbit','いっしょに あそぶ'],
  treasure: ['おほしさまを さがそう！','star','みつけた！'],
  chef: ['プリンが やいてくれたよ！','pancake','いただきます'],
  parcel: ['おとどけもの だよ！','plane','あける'],
  shower: ['あめのひの おさんぽ','duck','ぴちゃ ぴちゃ'],
  party: ['びっくり パーティー！','donut','かんぱい！'],
  newYear: ['あけまして おめでとう！','rice','おしょうがつ'],
  beans: ['せつぶん おには そと！','egg','ふくは うち！'],
  flowers: ['さくらの したで おはなみ','cherry','おべんとう'],
  wish: ['たなばた おねがいごと','star','かなえて！'],
  festival: ['なつまつりだよ！','melon','すいかわり'],
  costume: ['ハロウィン おかし ちょうだい！','cookie','どうぞ！'],
  winter: ['メリークリスマス！','bear','あける'],
  birthday: ['おたんじょうび おめでとう！','cake','ふーっ！'],
} as const satisfies Record<string, readonly [string,Gift,string]>
export type Occasion = keyof typeof surprises

export function tokyoDay(now = Date.now()) {
  return new Date(now + 9 * 3600000).toISOString().slice(0,10)
}

export function season(day: string, birthday?: string): Occasion | undefined {
  const md = day.slice(5)
  if (md === birthday) return 'birthday'
  const n = Number(md.replace('-', ''))
  if (n <= 107) return 'newYear'
  if (n >= 201 && n <= 204) return 'beans'
  if (n >= 325 && n <= 410) return 'flowers'
  if (n >= 701 && n <= 707) return 'wish'
  if (n >= 801 && n <= 831) return 'festival'
  if (n >= 1025 && n <= 1031) return 'costume'
  if (n >= 1218 && n <= 1225) return 'winter'
}

// Same surprise on all tablets, including before the first sync.
export function today(day: string, player: string, birthday?: string): Occasion {
  const special = season(day,birthday)
  if (special) return special
  const choices = ['visitor','treasure','chef','parcel','shower','party'] as const
  let seed = 7
  for (const c of player + day) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619)
  return choices[(seed >>> 0) % choices.length]
}
