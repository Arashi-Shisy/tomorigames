// 報酬・商品価格の編集はここだけ。npm run balance で一覧と必要回数を確認。
export const rewards = {
  snow:         { event: '雪遊び・宝物、雪山、的当て', coins: 1, item: 'star' },
  snowBuild:    { event: '雪遊び・雪だるま、かまくら完成', coins: 2, item: 'star' },
  pudding:      { event: 'プリンやさん・お会計', coins: 3, item: 'flan' },
  delivery:     { event: 'おにもつやさん・手渡し', coins: 3, item: 'plane' },
  dance:        { event: 'ダンス・できたよ', coins: 1, item: 'donut' },
  doctor:       { event: 'おいしゃさん・手当てして見送り', coins: 2, item: 'bear' },
  hide:         { event: 'かくれんぼ・発見、隠れる遊びの完了', coins: 2, item: 'cake' },
  bath:         { event: 'おふろ・注ぐ、頭に乗せる', coins: 1, item: 'duck' },
  bedtime:      { event: 'ねかしつけ・ひとり眠る', coins: 3, item: 'bear' },
  blocks:       { event: 'ぶろっく・列を消す', coins: 3, item: 'rocket' },
  kindergarten: { event: 'ようちえん・シール獲得', coins: 2, item: 'duck' },
  meal:         { event: 'ごはんタイマー・ごちそうさま', coins: 1, item: 'flan' },
  shoot:        { event: 'うちゅうまとあて・得点して終了', coins: 4, item: 'rocket' },
  study:        { event: 'おべんきょう・1問達成', coins: 5, item: 'star' },
  factoryFree:  { event: 'おかしこうじょう・自由制作', coins: 2, item: 'donut' },
  factory:      { event: 'おかしこうじょう・注文達成', coins: 5, item: 'donut' },
  restaurant:   { event: 'レストラン・みちえらび3人完了、ほかの遊びは配膳成功', coins: 4, item: 'cake' },
} as const satisfies Record<string, { event: string, coins: number, item: keyof typeof gifts }>

export const gifts = {
  bear: { name: 'くまさん', price: 16 },
  flan: { name: 'プリン', price: 10 },
  star: { name: 'おほしさま', price: 10 },
  duck: { name: 'あひる', price: 12 },
  plane: { name: 'ひこうき', price: 18 },
  donut: { name: 'ドーナツ', price: 12 },
  rocket: { name: 'ロケット', price: 20 },
  cake: { name: 'ケーキ', price: 16 },
}
export const furniture = {
  sofa: { name: 'ソファ', price: 42 },
  plant: { name: 'うえきばち', price: 24 },
  books: { name: 'ほんだな', price: 36 },
  piano: { name: 'ピアノ', price: 75 },
  blocks: { name: 'つみき', price: 28 },
  balls: { name: 'ボールかご', price: 38 },
  house: { name: 'おうち', price: 60 },
  tent: { name: 'テント', price: 65 },
  bench: { name: 'ベンチ', price: 32 },
  futon: { name: 'おふとん', price: 40 },
  chest: { name: 'おもちゃばこ', price: 35 },
  cushion: { name: 'クッション', price: 20 },
}
export const clothes = {
  school: { name: 'ようちえん', price: 30 },
  pilot: { name: 'ひこうし', price: 45 },
  royal: { name: 'おうさま', price: 65 },
  space: { name: 'うちゅうふく', price: 75 },
}
export const items = { ...gifts, ...furniture, ...clothes }
