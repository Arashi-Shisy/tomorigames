const lines = {
  bubbles:'あわの うみだ〜！', giant:'おおきな プリン！', snowball:'ころころ たすけて〜！',
  laugh:'むにゃ… あはははっ！', bell:'はーい！ はーい！ はーい！', tower:'てんじょうに とどいた！',
  photo:'おそろい！ はい チーズ！', dance:'ふたりで くるりん！', hide:'ばあっ！',
  blocks:'ほしの あめだよ！', art:'にじが でたよ！', meal:'おかわり いっぱい！',
  shoot:'ながれぼしの パレード！', study:'はなまる いっぱい！', sort:'ロボットも くるくる！',
}
export type Trick = keyof typeof lines
export function trick(id: Trick) {
  window.dispatchEvent(new CustomEvent('tomori-trick', { detail: { id, text: lines[id] } }))
}
export function repeat(id: Trick, times: number, within = 2500) {
  const taps: number[] = []
  return () => {
    const now = performance.now()
    taps.push(now)
    while (taps[0] < now - within) taps.shift()
    if (taps.length >= times) { taps.length = 0; trick(id) }
  }
}
