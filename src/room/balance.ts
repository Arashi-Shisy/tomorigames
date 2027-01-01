// 報酬・商品価格の編集はここだけ。npm run balance で一覧と必要回数を確認。
export const furniturePrices = { W:4, F:3, C:2, M:6, B:5, D:4 }
export const giftChance = .05
export const rewards = {
  snow:         { event: '雪遊び・宝物、雪山、的当て', coins: 1, item: 'star' },
  snowBuild:    { event: '雪遊び・雪だるま、かまくら完成', coins: 2, item: 'star' },
  pudding:      { event: '旧版のプリン接客', coins: 3, item: 'flan' },
  // 旧版の未送信報酬だけに使用。現在の配達は品物の定価で精算する。
  delivery:     { event: '旧版の配達', coins: 3, item: 'plane' },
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
  factoryFree:  { event: '旧版のおかしこうじょう・自由制作', coins: 2, item: 'donut' },
  factory:      { event: '旧版のおかしこうじょう・注文達成', coins: 5, item: 'donut' },
  restaurant:   { event: 'おにもつしわけ・5個のしわけ成功', coins: 4, item: 'cake' },
} as const satisfies Record<string, { event: string, coins: number, item: keyof typeof gifts }>

// 空腹の増減、幸せの増加。単独の世話や接客では遊んだ相手をゲーム側で指定。
export const playCare = {
  snow: [4, 4], snowBuild: [6, 8], pudding: [-8, 5], delivery: [5, 6],
  dance: [8, 9], doctor: [0, 6], hide: [6, 7], bath: [1, 4], bedtime: [0, 7],
  blocks: [2, 5], kindergarten: [3, 6], meal: [-30, 8], shoot: [3, 5],
  study: [2, 7], factoryFree: [1, 4], factory: [2, 7], restaurant: [2, 7],
} satisfies Record<keyof typeof rewards, [number, number]>

const treats = {
  flan: { name: 'プリン', price: 10 },
  partyCake: { name: 'ほしの パーティーケーキ', price: 19 },
  donut: { name: 'ドーナツ', price: 12 },
  cake: { name: 'ケーキ', price: 12 },
  cookie: { name: 'クッキー', price: 12 },
  waffle: { name: 'ワッフル', price: 12 },
  macaron: { name: 'マカロン', price: 12 },
  ice: { name: 'アイス', price: 12 },
  pancake: { name: 'ホットケーキ', price: 12 },
}
const fruits = {
  apple: { name: 'りんご', price: 12 },
  melon: { name: 'すいか', price: 16 },
  banana: { name: 'バナナ', price: 11 },
  berry: { name: 'いちご', price: 6 },
  peach: { name: 'もも', price: 15 },
  pear: { name: 'なし', price: 12 },
  persimmon: { name: 'かき', price: 11 },
  cherry: { name: 'さくらんぼ', price: 7 },
}
const meals = {
  rice: { name: 'おにぎり', price: 13 },
  milk: { name: 'ぎゅうにゅう', price: 11 },
  juice: { name: 'ジュース', price: 12 },
  shrimp: { name: 'えびてん', price: 16 },
  sushi: { name: 'おすし', price: 20 },
  egg: { name: 'たまご', price: 11 },
  carrot: { name: 'にんじん', price: 11 },
  tomato: { name: 'トマト', price: 11 },
}
export type Ingredient = keyof typeof treats | keyof typeof fruits | keyof typeof meals
export type CookingStep = 'cut' | 'mix' | 'bake' | 'fry' | 'simmer' | 'layer'
export const dishes = {
  omelet: { name: 'オムレツ', price: 27, ingredients: ['egg', 'tomato'], steps: ['mix', 'bake'] },
  friedRice: { name: 'チャーハン', price: 42, ingredients: ['carrot', 'rice', 'egg'], steps: ['cut', 'mix', 'fry'] },
  soup: { name: 'やさいスープ', price: 39, ingredients: ['tomato', 'carrot', 'milk'], steps: ['cut', 'simmer'] },
  berryMilk: { name: 'いちごミルク', price: 22, ingredients: ['berry', 'milk'], steps: ['cut', 'mix'] },
  parfait: { name: 'フルーツパフェ', price: 36, ingredients: ['banana', 'ice', 'cherry'], steps: ['cut', 'layer'] },
  bakedApple: { name: 'やきりんご', price: 15, ingredients: ['apple'], steps: ['cut', 'bake'] },
} as const satisfies Record<string, { name: string, price: number, ingredients: readonly Ingredient[], steps: readonly CookingStep[] }>
export type Dish = keyof typeof dishes

const toys = {
  bear: { name: 'くまさん', price: 16 },
  star: { name: 'おほしさま', price: 10 },
  duck: { name: 'あひる', price: 12 },
  plane: { name: 'ひこうき', price: 18 },
  rocket: { name: 'ロケット', price: 20 },
  boat: { name: 'ヨット', price: 15 },
  car: { name: 'くるま', price: 17 },
  robot: { name: 'ロボット', price: 24 },
}
const animals = {
  dog: { name: 'わんちゃん', price: 18 },
  cat: { name: 'ねこちゃん', price: 18 },
  rabbit: { name: 'うさぎ', price: 17 },
  squirrel: { name: 'りす', price: 16 },
  elephant: { name: 'ぞうさん', price: 21 },
  giraffe: { name: 'きりん', price: 20 },
  tanuki: { name: 'たぬき', price: 16 },
  bird: { name: 'ひよこ', price: 13 },
}
const rest = {
  sofa: { name: 'ソファ', price: 36 },
  bench: { name: 'ベンチ', price: 36 },
  futon: { name: 'おふとん', price: 40 },
  cushion: { name: 'クッション', price: 26 },
  berryChair: { name: 'いちごイス', price: 48 },
  orangeSeat: { name: 'みかんイス', price: 38 },
  bed: { name: 'ほしのベッド', price: 31 },
  daisyMat: { name: 'おはなマット', price: 26 },
}
const daily = {
  kitchen: { name: 'キッチン', price: 70 },
  fridge: { name: 'れいぞうこ', price: 48 },
  teaTable: { name: 'おちゃかい', price: 44 },
  vanity: { name: 'ドレッサー', price: 55 },
  tub: { name: 'おふろ', price: 60 },
  tank: { name: 'すいそう', price: 45 },
  tulips: { name: 'チューリップ', price: 25 },
}
const playroom = {
  waterSlide: { name: 'ウォータースライダー', price: 61 },
  pool: { name: 'プール', price: 38 },
  hideout: { name: 'ひみつきち', price: 52 },
  horse: { name: 'もくば', price: 39 },
  slide: { name: 'すべりだい', price: 40 },
  castle: { name: 'おしろ', price: 56 },
  blocks: { name: 'つみき', price: 28 },
  balls: { name: 'ボールかご', price: 38 },
  house: { name: 'おうち', price: 60 },
  tent: { name: 'テント', price: 38 },
  chest: { name: 'おもちゃばこ', price: 56 },
}
const hobbies = {
  books: { name: 'ほんだな', price: 52 },
  piano: { name: 'ピアノ', price: 75 },
  radio: { name: 'ラジオ', price: 34 },
  tv: { name: 'テレビ', price: 58 },
  easel: { name: 'おえかき', price: 36 },
  scope: { name: 'ぼうえんきょう', price: 52 },
  train: { name: 'きしゃ', price: 42 },
  drums: { name: 'ドラム', price: 56 },
}
const jobs = {
  chef: { name: 'ケーキやさん', price: 42 },
  farmer: { name: 'のうかさん', price: 36 },
  fire: { name: 'しょうぼうし', price: 52 },
  doctor: { name: 'おいしゃさん', price: 48 },
  pilot: { name: 'ひこうし', price: 45 },
  space: { name: 'うちゅうふく', price: 75 },
}
const casual = {
  yukata: { name: 'ゆかた', price: 55 },
  winter: { name: 'セーター', price: 38 },
  pajamas: { name: 'パジャマ', price: 28 },
  rain: { name: 'かっぱ', price: 32 },
  school: { name: 'ようちえん', price: 30 },
}
const fantasy = {
  fairy: { name: 'ようせい', price: 68 },
  wizard: { name: 'まほうつかい', price: 70 },
  dino: { name: 'きょうりゅう', price: 58 },
  mermaid: { name: 'にんぎょ', price: 80 },
  royal: { name: 'おうさま', price: 65 },
}

export const pots = {
  pot: { name: 'たねの はち', price: 12 },
  plant: { name: 'うえきばち', price: 24 },
}
const flowers = {
  sunflower: { name: 'ひまわり', price: 16 },
  tulip: { name: 'チューリップの はな', price: 14 },
}
export const seeds = {
  berrySeed: { name: 'いちごの たね', price: 8, crop: 'berry', yield: 2 },
  cherrySeed: { name: 'さくらんぼの たね', price: 9, crop: 'cherry', yield: 2 },
  sunflowerSeed: { name: 'ひまわりの たね', price: 10, crop: 'sunflower', yield: 1 },
  tulipSeed: { name: 'チューリップの たね', price: 10, crop: 'tulip', yield: 1 },
} as const
export const growthMs = 7.5 * 60_000

export const shelves = {
  presents: { おやつ: treats, くだもの: fruits, ごはん: meals, りょうり: dishes, おもちゃ: toys, どうぶつ: animals, おはな: flowers },
  decorate: { くつろぐ: rest, くらし: daily, あそび: playroom, しゅみ: hobbies, おにわ: pots },
  seeds: { たね: seeds },
  dress: { おしごと: jobs, おでかけ: casual, ゆめ: fantasy },
}
export const food = { ...treats, ...fruits, ...meals, ...dishes }
export const gifts = { ...food, ...toys, ...animals, ...flowers }
export const furniture = { ...rest, ...daily, ...playroom, ...hobbies, ...pots }
export const clothes = { ...jobs, ...casual, ...fantasy }
export const items = { ...gifts, ...furniture, ...clothes, ...seeds }
