import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { labels, unitPrice, divisible, portions } from '../src/room/materials.ts'
import { cost, paints, pattern, products } from '../src/games/workshop/recipes.ts'
import { dishes, seeds, pots, growthMs, food, gifts, furniture, clothes, items, rewards, playCare } from '../src/room/balance.ts'

const groups = { プレゼント: gifts, 家具: furniture, 洋服: clothes, 種: seeds }
const entries = Object.entries(rewards)
const tiers = [...new Set(entries.map(([, r]) => r.coins))].sort((a, b) => a - b)
const prices = Object.fromEntries(Object.entries(items).map(([id, item]) => [id, item.price]))
const payouts = Object.fromEntries(entries.map(([id, { coins, item }]) => [id, { coins, item }]))

for (const n of [...tiers, ...Object.values(prices)]) {
  if (!Number.isSafeInteger(n) || n <= 0) throw Error('報酬と価格は正の整数にしてください')
}
if (entries.some(([, r]) => !Object.hasOwn(gifts, r.item))) throw Error('不明なプレゼントです')
if (Math.min(...Object.values(prices)) <= Math.max(...tiers)) throw Error('1回の報酬で購入できる商品があります')

const balance = {
  prices, payouts, playCare,
  materialPrices: Object.fromEntries(Object.keys(labels).map(key => [key,unitPrice(key)])),
  portions: Object.fromEntries(divisible.map(key => [key,portions(key)])),
  harvest: Object.fromEntries(Object.entries(seeds).map(([id, seed]) => [id, seed.yield])),
  paints: Object.keys(paints),
  workshop: Object.fromEntries(products.map(id => [id, { board: pattern(id), price: cost(id) }])),
  pots: Object.keys(pots), growthMs,
  seeds: Object.fromEntries(Object.entries(seeds).map(([id, seed]) => [id, seed.crop])),
  cooking: Object.fromEntries(Object.entries(dishes).map(([id, { ingredients, steps }]) => [id, { ingredients, steps }])),
  food: Object.keys(food),
  furniture: Object.keys(furniture),
  clothes: Object.keys(clothes),
}
const sql = `-- Generated from src/room/balance.ts by npm run balance -- --migration
create or replace function tomori.game_balance()
returns jsonb language sql immutable security invoker set search_path = '' as $$
  select '${JSON.stringify(balance).replaceAll("'", "''")}'::jsonb
$$;
revoke execute on function tomori.game_balance() from public, authenticated;
grant execute on function tomori.game_balance() to anon;
`
const dir = 'supabase/migrations'
const previous = readdirSync(dir).filter(file => file.endsWith('_game_balance.sql')).sort().at(-1)
const current = previous && readFileSync(dir + '/' + previous, 'utf8').replaceAll('\r','').startsWith(sql)

if (process.argv.includes('--migration')) {
  if (current) console.log('設定は反映済みです')
  else {
    const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14)
    const path = dir + '/' + stamp + '_game_balance.sql'
    writeFileSync(path, sql, { flag: 'wx' })
    console.log(path)
  }
} else if (process.argv.includes('--check')) {
  if (!current) throw Error('npm run balance -- --migration で設定を同期してください')
} else {
  console.table(entries.filter(([id]) => !['pudding','delivery','factoryFree','factory'].includes(id)).map(([id, r]) => ({
    達成条件: r.event, 空腹: playCare[id][0], 幸せ: playCare[id][1], コイン: r.coins, プレゼント: gifts[r.item].name,
  })))
  console.log('販売と配達で受け取るのは品物の定価です。')
  console.table(products.map(id => ({
    家具:furniture[id].name, 素材費:cost(id), 定価:prices[id], 利益:prices[id] - cost(id),
  })))
  console.table(Object.values(seeds).map(({name,price,crop,yield:count}) => ({
    種:name, 種の価格:price, 収穫数:count, 定価:prices[crop], 利益:prices[crop] * count - price,
  })))
  console.log('残高ゼロから購入までに必要な達成回数')
  console.table(Object.entries(groups).flatMap(([group, catalog]) =>
    Object.values(catalog).sort((a, b) => a.price - b.price).map(({ name, price }) => ({
      種別: group, 商品: name, 価格: price,
      ...Object.fromEntries(tiers.map(n => [n + '枚ずつ', Math.ceil(price / n)])),
    }))))
}
