import test from 'node:test'
import assert from 'node:assert/strict'
import { clothes, food, gifts, shelves } from '../src/room/balance.ts'
import { advanceCare, apply, condition, friends, furniture, initial, places, rewards, items } from '../src/room/model.ts'
import { playerName, projected, reconcile } from '../src/room/sync.ts'

test('新しい部屋はコイン10枚だけで、家具もアイテムもない', () => {
  assert.equal(initial.coins, 10)
  assert.deepEqual(initial.bag, {})
  assert.deepEqual(initial.furniture, {})
  assert.deepEqual(initial.outfits, {})
  assert.deepEqual(initial.gifts, {})
  assert.equal(apply(initial, { action: 'place', item: 'sofa', target: 'left' }), initial)
  assert.equal(apply(initial, { action: 'give', item: 'bear', target: 'purin' }), initial)
})

test('名前の前後の空白と文字幅をそろえ、空の名前は受け付けない', () => {
  assert.equal(playerName('　ともり '), 'ともり')
  assert.equal(playerName('ＡＢＣ'), 'ABC')
  assert.equal(playerName('　 '), '')
  assert.equal(playerName('あ'.repeat(21)), '')
})

test('別の端末の報酬が先に届いても、自分の未送信分は消えない', () => {
  const prize = { action: 'earn', item: 'star' }
  const save = { device: 'first', synced: initial, pending: [prize], ack: 0 }
  const other = apply(initial, { action: 'earn', item: 'bear' })
  const merged = reconcile(save, { room: other, ack: 0, accepted: true })
  assert.equal(projected(merged).coins, 12)
  assert.equal(projected(merged).bag.star, 1)
  const reply = { room: apply(other, prize), ack: 1, accepted: true }
  const synced = reconcile(merged, reply)
  assert.equal(synced.pending.length, 0)
  assert.deepEqual(reconcile(synced, reply), synced)
  assert.equal(reconcile(synced, { room: other, ack: 0, accepted: true }), synced)
})

test('最後の一個を別の端末が渡した場合は次の報酬だけを反映する', () => {
  const give = { action: 'give', item: 'bear', target: 'purin' }
  const earn = { action: 'earn', item: 'cake' }
  const room = { ...initial, bag: { bear: 1 } }
  const save = { device: 'second', synced: room, pending: [give, earn], ack: 0 }
  const other = apply(room, { ...give, target: 'muffin' })
  const merged = reconcile(save, { room: other, ack: 1, accepted: false })
  assert.deepEqual(merged.pending, [earn])
  assert.deepEqual(projected(merged), apply(other, earn))
})

test('ゲーム報酬を受け取り、同じ品をふたりに一つずつ渡す', () => {
  const prize = { action: 'earn', item: rewards.doctor.item, target: 'doctor' }
  const earned = apply(apply(initial, prize), prize)
  assert.equal(earned.coins, initial.coins + 2 * rewards.doctor.coins)
  assert.equal(earned.bag.bear, 2)
  const first = apply(earned, { action: 'give', item: 'bear', target: 'purin' })
  const both = apply(first, { action: 'give', item: 'bear', target: 'muffin' })
  assert.equal(both.bag.bear, 0)
  assert.deepEqual(both.gifts, { purin: { last: 'bear', count: 1 }, muffin: { last: 'bear', count: 1 } })
  assert.equal(apply(both, { action: 'give', item: 'bear', target: 'purin' }), both)
  assert.equal(both.revision, 4)
})

test('買えない時は残高と同期番号を変えず、家具は複数購入できる', () => {
  assert.equal(apply(initial, { action: 'buy', item: 'piano' }), initial)
  const owned = { ...initial, coins: 100, bag: { sofa: 1 } }
  assert.equal(apply(owned, { action: 'buy', item: 'sofa' }).bag.sofa, 2)
  const bought = apply({ ...initial, coins: items.cake.price + 5 }, { action: 'buy', item: 'cake' })
  assert.equal(bought.coins, 5)
  assert.equal(bought.bag.cake, 1)
  assert.equal(initial.bag.cake, undefined)
})

test('家具を移すと元の場所が空き、入れ替えた家具もまた置ける', () => {
  const original = { ...initial, bag: { sofa: 1, plant: 1 }, furniture: { left: 'sofa', right: 'plant' } }
  const moved = apply(original, { action: 'place', item: 'sofa', target: 'right' })
  assert.deepEqual(moved.furniture, { right: 'sofa' })
  const replaced = apply(moved, { action: 'place', item: 'plant', target: 'frontLeft' })
  assert.deepEqual(replaced.furniture, { right: 'sofa', frontLeft: 'plant' })
  const packed = apply(replaced, { action: 'place', item: 'sofa', target: 'bag' })
  assert.deepEqual(packed.furniture, { frontLeft: 'plant' })
  assert.equal(packed.bag.sofa, 1)
  assert.equal(apply(packed, { action: 'place', item: 'piano', target: 'left' }), packed)
})

test('3人の状態は別々に変わり、以前の端末データも初期値から遊べる', () => {
  const old = { ...initial, bag: { bear: 1 }, care: undefined, outfits: undefined }
  const earned = apply(old, { action: 'earn', item: 'cake' })
  for (const who of friends) assert.deepEqual(condition(earned, who), { hunger: 40, happiness: 62 })
  const fed = apply(earned, { action: 'give', item: 'cake', target: 'tomori' })
  const happy = apply(fed, { action: 'give', item: 'bear', target: 'muffin' })
  assert.deepEqual(condition(happy, 'tomori'), { hunger: 0, happiness: 77 })
  assert.deepEqual(condition(happy, 'muffin'), { hunger: 40, happiness: 97 })
  assert.deepEqual(condition(happy, 'purin'), { hunger: 40, happiness: 62 })
  assert.deepEqual(condition(old, 'tomori'), { hunger: 40, happiness: 60 })
})

test('たくさん遊んでも食べても空腹と幸せは0〜100の範囲', () => {
  let room = initial
  for (let i = 0; i < 20; i++) room = apply(room, { action: 'earn', item: 'donut', target: 'dance' })
  assert.deepEqual(condition(room, 'purin'), { hunger: 100, happiness: 100 })
  for (let i = 0; i < 20; i++) room = apply(room, { action: 'give', item: 'donut', target: 'purin' })
  assert.deepEqual(condition(room, 'purin'), { hunger: 0, happiness: 100 })
})

test('購入した服を3人で共有でき、普段着に戻してもほかの子の服は変わらない', () => {
  const dress = { action: 'dress', item: 'pilot', target: 'tomori' }
  const buy = { action: 'buy', item: 'pilot' }
  assert.equal(apply(initial, dress), initial)
  const bought = apply({ ...initial, coins: items.pilot.price + 2 }, buy)
  assert.equal(apply(bought, buy), bought)
  const matching = friends.reduce((room, target) => apply(room, { ...dress, target }), bought)
  assert.deepEqual(matching.outfits, { tomori: 'pilot', purin: 'pilot', muffin: 'pilot' })
  const changed = apply(matching, { ...dress, item: 'usual' })
  assert.deepEqual(changed.outfits, { purin: 'pilot', muffin: 'pilot' })
  assert.equal(changed.bag.pilot, 1)
  assert.equal(changed.coins, 2)
})

test('12か所の全てに別々の家具を置ける', () => {
  let room = { ...initial, coins: 1000 }
  const catalog = Object.keys(furniture).slice(0, places.length)
  assert.equal(places.length, 12)
  for (const [i, target] of places.entries()) {
    const item = catalog[i]
    if (!room.bag[item]) room = apply(room, { action: 'buy', item })
    room = apply(room, { action: 'place', item, target })
  }
  assert.deepEqual(places.map(slot => room.furniture[slot]), catalog)
})

test('端末を切り替えても経過時間を重複させず、1時間未満の端数を残す', () => {
  const hour = 3_600_000
  const start = { ...initial, care_at: new Date(0).toISOString() }
  const first = advanceCare(start, 12.5 * hour)
  assert.deepEqual(condition(first, 'tomori'), { hunger: 64, happiness: 48 })
  assert.equal(advanceCare(first, 12.9 * hour), first)
  assert.equal(advanceCare(first, 0), first)
  assert.deepEqual(advanceCare(first, 13 * hour), advanceCare(start, 13 * hour))
  assert.equal(first.revision, start.revision)
})

test('数日後は満腹だった子も空腹になり、未送信のおやつは一度だけ反映する', () => {
  const synced = { ...initial, bag: { flan: 1 }, care_at: new Date(0).toISOString(), care: { tomori: { hunger: 0, happiness: 100 } } }
  const now = 120 * 3_600_000
  assert.deepEqual(condition(advanceCare(synced, now), 'tomori'), { hunger: 100, happiness: 30 })
  const pending = [{ action: 'give', target: 'tomori', item: 'flan' }]
  const save = { synced, pending, device: 'a', ack: 0 }
  assert.deepEqual(condition(projected(save, now), 'tomori'), { hunger: 50, happiness: 45 })
  assert.deepEqual(projected(save, now), apply(advanceCare(synced, now), pending[0]))
})

test('高い報酬でも1回で買えず、低い報酬を積み重ねても手が届く商品がある', () => {
  const low = rewards.snow.coins
  assert.equal(rewards.bath.coins, low)
  assert.ok(rewards.snowBuild.coins > low)
  assert.ok(rewards.factory.coins > rewards.factoryFree.coins)
  assert.ok(rewards.study.coins > rewards.pudding.coins)
  const cheapest = Math.min(...Object.values(items).map(i => i.price))
  assert.ok(cheapest >= 2 * Math.max(...Object.values(rewards).map(r => r.coins)))
  assert.ok(cheapest <= 12 * low)
})

test('ゲームごとの報酬を同期し、同じ品物でも別の達成条件の金額を使う', () => {
  for (const [target, { item, coins }] of Object.entries(rewards)) {
    const earn = { action: 'earn', target, item }
    const save = { synced: initial, ack: 0, pending: [earn], device: 'a' }
    const room = projected(save)
    assert.equal(room.coins, initial.coins + coins)
    assert.equal(room.bag[item], (initial.bag[item] ?? 0) + 1)
    assert.deepEqual(projected(reconcile(save, { room, ack: 1, accepted: true })), room)
  }
  assert.equal(apply(initial, { action: 'earn', target: 'study', item: 'cake' }), initial)
})

test('表示価格で購入し、古い価格のままの購入は実行しない', () => {
  const room = { ...initial, coins: 200 }
  const buy = { action: 'buy', item: 'piano', target: String(items.piano.price) }
  assert.equal(apply(room, buy).coins, 200 - items.piano.price)
  assert.equal(apply(room, { ...buy, target: '15' }), room)
})

test('どの商品も一つの売り場だけに並び、購入後に使える', () => {
  const ids = []
  for (const [section, catalog] of Object.entries({ presents: gifts, decorate: furniture, dress: clothes })) {
    const listed = Object.values(shelves[section]).flatMap(group => Object.keys(group))
    assert.deepEqual(listed.sort(), Object.keys(catalog).sort())
    ids.push(...listed)
  }
  assert.equal(new Set(ids).size, ids.length)
  for (const item of ids) {
    const coins = items[item].price
    const bought = apply({ ...initial, coins }, { action: 'buy', item, target: String(coins) })
    assert.equal(bought.coins, 0, item)
    assert.equal(bought.bag[item], 1, item)
    if (item in gifts) {
      const fed = apply(bought, { action: 'give', item, target: 'tomori' })
      assert.equal(fed.bag[item], 0, item)
      assert.deepEqual(condition(fed, 'tomori'), item in food
        ? { hunger: 0, happiness: 75 } : { hunger: 40, happiness: 95 }, item)
    } else if (item in clothes) {
      for (const target of friends) {
        assert.equal(apply(bought, { action: 'dress', item, target }).outfits[target], item)
      }
    } else {
      assert.equal(apply(bought, { action: 'place', item, target: 'left' }).furniture.left, item)
    }
  }
})

test('おもいでは展示中とお気に入りを残し、満杯なら新しい保存を断る', () => {
  const works = Array.from({length:60},(_,i)=>({id:String(i),kind:'snow',size:40,at:i,favorite:i===59}))
  const room = {...initial,life:{display:'58',works}}
  const save = {action:'life',item:'save',change:{op:'save',work:{id:'new',kind:'snow',size:43,at:100}}}
  const after = apply(room,save)
  assert.equal(after.life.works.length,60)
  assert.deepEqual(after.life.works.slice(-3).map(w=>w.id),['56','58','59'])
  const full = {...room,life:{works:works.map(work=>({...work,favorite:true}))}}
  assert.equal(apply(full,save),full)
})
