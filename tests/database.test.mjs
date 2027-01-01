import { items, seeds } from '../src/room/balance.ts'
import { requirements, restock } from '../src/room/materials.ts'
import { today, tokyoDay, surprises, season } from '../src/room/calendar.ts'
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { apply, condition, initial, rewards, friends } from '../src/room/model.ts'

const db = new PGlite()
after(() => db.close())
await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;`)
for (const file of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort()) {
  if (file.endsWith('_three_rooms.sql')) {
    await db.exec(`insert into tomori.players(name) values ('ひっこし');
      insert into tomori.rooms(save_key,bag,life)
      select room_id,'{"bed":1,"cake":1}',
        '{"rooms":{"bedroom":{"left":"bed"}},"looks":{"tomori":{"dirty":true},"purin":{"dirty":true}},
          "works":[{"id":"old","kind":"photo","area":"bedroom","furniture":{"left":"bed"},"outfits":{}}]}'
      from tomori.players where name='ひっこし'`)
  }
  await db.exec(readFileSync('supabase/migrations/' + file, 'utf8'))
}

async function sync(name, device, seq = 0, action = 'read', item = null, target = null) {
  await db.exec('set role anon')
  try {
    const { rows } = await db.query('select public.tomori_sync($1,$2,$3,$4,$5,$6) as result',
      [name,device,seq,action,item,target])
    return rows[0].result
  } finally { await db.exec('reset role') }
}

test('全ゲームで参加者だけが変化し、端末の計算とDBが一致する', async () => {
  const id = crypto.randomUUID()
  let room = initial
  let seq = 0
  for (const [target, {item}] of Object.entries(rewards)) {
    const partner = target === 'doctor' ? 'solo' : target === 'pudding' ? 'muffin' : target === 'bedtime' ? 'purin' : undefined
    const previous = room
    room = apply(room, {action:'earn',item,target,partner})
    const reply = await sync('あそび',id,++seq,'earn',item,partner ? target + ':' + partner : target)
    assert.ok(reply.accepted)
    assert.deepEqual(reply.room.care,room.care,target)
    for (const who of friends) {
      if (partner && who !== 'tomori' && who !== partner)
        assert.deepEqual(condition(room,who),condition(previous,who))
    }
  }
  await db.exec("update tomori.rooms set care_at=now()-interval '2 months' where revision > 0")
  const old = await sync('あそび',id)
  assert.equal(old.room.care.tomori.happiness,30)
  assert.equal(old.room.care.tomori.hunger,100)
})

test('旧家具を別室へ移す・作品の再送と別端末での二重消費', async () => {
  const id = crypto.randomUUID()
  const second = crypto.randomUUID()
  const name = 'ふたり'
  await sync(name,id)
  await db.exec("update tomori.rooms set furniture='{\"left\":\"sofa\"}',bag='{\"sofa\":1}' where save_key=(select room_id from tomori.players where name='ふたり')")
  let room = (await sync(name,id)).room
  const work = {kind:'sweet',line:['donut','cream'],at:100,id:'one'}
  const moves = [
    {action:'place',item:'sofa',area:'garden',target:'backA'},
    ...[{op:'save',work},{op:'favorite',id:'one'},{op:'display',id:'one'},
      {op:'look',who:'muffin',look:{sleeping:true}},{op:'deliver',furniture:'sofa'},
      {op:'seen',id:'snow'},{op:'eat',id:'one',who:'muffin'}]
      .map(change => ({ action:'life', item:change.op, change })),
  ]
  for (const [i,move] of moves.entries()) {
    const args = [name,id,i+1,move.action,move.item,move.change ? JSON.stringify(move.change) : 'garden:backA']
    const reply = await sync(...args)
    assert.equal(reply.accepted,true,move.item)
    room = apply(room,move)
    assert.deepEqual(reply.room,room)
    assert.deepEqual((await sync(...args)).room,room)
  }
  assert.deepEqual(room.furniture,{})
  assert.equal(room.life.rooms.garden.backA,'sofa')
  const stale = await sync(name,second,1,'life','eat',JSON.stringify(moves.at(-1).change))
  assert.equal(stale.accepted,false)
  assert.deepEqual(stale.room,room)
})

test('日替わりは日本時間、誕生日と季節を優先し、同じ日は同じ遊び', () => {
  assert.equal(tokyoDay(Date.parse('2026-12-31T15:00:00Z')),'2027-01-01')
  const dates = ['01-01','02-03','04-01','07-07','08-10','10-31','12-25']
  assert.deepEqual(dates.map(md => season('2027-'+md)),['newYear','beans','flowers','wish','festival','costume','winter'])
  assert.equal(today('2027-01-01','ともり','01-01'),'birthday')
  const ids = new Set(Array.from({length:30}, (_,i) => today('2027-06-' + String(i+1).padStart(2,'0'),'ともり')))
  assert.equal(ids.size,6)
})

test('全イベントの品、2台目での重複受取と未来日の拒否', async () => {
  const date = tokyoDay()
  for (const [event,[,item]] of Object.entries(surprises)) {
    const name = '日' + event
    const take = date => sync(name,crypto.randomUUID(),1,'life','daily', JSON.stringify({op:'daily',date,event}))
    const first = await take(date)
    assert.equal(first.room.bag[item],1,event)
    assert.equal((await take(date)).accepted,false)
    assert.equal((await take('2099-01-01')).accepted,false)
  }
})

test('保護者の宛先制限、匿名拒否、予約配信と再送、宝物の重複拒否', async () => {
  const uid = crypto.randomUUID(), other = crypto.randomUUID()
  await sync('まい',crypto.randomUUID())
  await db.query('insert into auth.users values ($1),($2)',[uid,other])
  await db.query("insert into tomori.guardians select $1,room_id from tomori.players where name='まい'",[uid])
  const send = async (user, name, kind, item = null, delay = 0, request = crypto.randomUUID()) => {
    await db.exec(user ? 'set role authenticated' : 'set role anon')
    try {
      await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user ?? ''])
      const result = await db.query(`select public.tomori_parent($1,$2,'よくできたね','muffin',
         $3,now()+make_interval(hours=>$4),$5) sent`,[name,kind,item,delay,request])
      return result.rows[0].sent
    } finally { await db.exec('reset role') }
  }
  await assert.rejects(send(null,'まい','letter'),/permission denied/)
  await assert.rejects(send(other,'まい','letter'),/Forbidden/)
  await assert.rejects(send(uid,'ともり','letter'),/Forbidden/)
  await assert.rejects(send(uid,'まい','gift','not-in-catalog'),/Invalid mail/)
  assert.deepEqual(await send(uid,null,'list'),['まい'])
  for (const kind of ['letter','speech','gift','treasure','party','birthday']) {
    const key = crypto.randomUUID()
    for(let n=0;n<2;n++) await send(uid,'まい',kind,'cake',kind==='party'?1:0,key)
  }
  const first = await sync('まい',crypto.randomUUID())
  const mail = first.room.life.inbox
  assert.equal(mail.length,5)
  assert.ok(!mail.some(m => m.kind==='party'))
  assert.ok(!JSON.stringify(first).includes(uid))
  const claim = id => sync('まい',crypto.randomUUID(),1,'life','open',JSON.stringify({op:'open',id,item:'rice'}))
  assert.equal((await claim(crypto.randomUUID())).accepted,false)
  for(const m of mail) {
    assert.equal((await claim(m.id)).accepted,true)
    assert.equal((await claim(m.id)).accepted,false)
  }
  await db.exec('update tomori.mail set due_at=now()')
  const last = await sync('まい',crypto.randomUUID())
  assert.equal(last.room.life.inbox.length,6)
  assert.equal(last.room.life.inbox[0].kind,'party')
  assert.deepEqual(last.room.bag,{cake:2})
  assert.deepEqual((await sync('まい',crypto.randomUUID())).room,last.room)
})

test('記念写真から他室と重複なく一度に復元し、未所有の家具や不正なレシピを拒否', async () => {
  const id = crypto.randomUUID(), name = 'もようがえ'
  await sync(name,id)
  await db.exec(`update tomori.rooms set bag='{"sofa":1,"plant":1,"pajamas":1,"cake":1}',
    furniture='{"left":"sofa"}' where save_key=(select room_id from tomori.players where name='もようがえ')`)
  const photo = {id:'a',at:123,kind:'photo',area:'garden',furniture:{right:'sofa'},outfits:{purin:'pajamas'}}
  let room = (await sync(name,id)).room
  let seq=0
  const change = event => sync(name,id,++seq,'life',event.op,JSON.stringify(event))
  for (const work of [{...photo,furniture:{left:'bed'}},{...photo,furniture:{left:'plant',right:'plant'}},
    {...photo,outfits:{tomori:'pilot'}},{id:'x',kind:'sweet',line:['broken']},{id:'x',kind:'drawing',strokes:false}]) {
    assert.equal((await change({op:'save',work})).accepted,false)
  }
  for (const event of [{op:'save',work:photo},{op:'restore',id:'a'}]) {
    room = apply(room,{action:'life',item:event.op,change:event})
    const reply = await change(event)
    assert.ok(reply.accepted)
    assert.deepEqual(reply.room,room)
  }
  assert.deepEqual(room.furniture,{})
  assert.deepEqual(room.life.rooms.garden,photo.furniture)
  const feed = await sync(name,id,++seq,'give','cake','muffin')
  assert.deepEqual(feed.room,apply(room,{action:'give',item:'cake',target:'muffin'}))
  assert.equal(feed.room.life.looks.muffin.dirty,true)
})

test('旧寝室の写真と家具は残り、ともりはプレゼントも手作りも口元が汚れない', async () => {
  const name = 'ひっこし', device = crypto.randomUUID()
  let room = (await sync(name,device)).room
  assert.deepEqual(room.life.rooms,{})
  assert.equal(room.bag.bed,1)
  assert.equal(room.life.works[0].area,'bedroom')
  assert.equal(room.life.looks.tomori.dirty,undefined)
  assert.equal(room.life.looks.purin.dirty,true)
  let seq = 0
  const work = {id:'snack',kind:'flan',at:100,dish:{color:2,shape:0}}
  for (const move of [
    {action:'give',item:'cake',target:'tomori'},
    ...[{op:'save',work},{op:'eat',who:'tomori',id:'snack'},{op:'restore',id:'old'}]
      .map(change => ({action:'life',item:change.op,change})),
  ]) {
    room = apply(room,move)
    const reply = await sync(name,device,++seq,move.action,move.item,move.target ?? JSON.stringify(move.change))
    assert.ok(reply.accepted)
    assert.deepEqual(reply.room,room)
    assert.equal(room.life.looks.tomori.dirty,undefined)
  }
  assert.deepEqual(room.furniture,{left:'bed'})
})

test('にわで種を使い、2回の水やりと時間経過で収穫し、実と花を贈る', async () => {
  const id = crypto.randomUUID()
  const name = 'さいばい'
  await sync(name,id)
  await db.exec("update tomori.rooms set coins=100 where save_key=(select room_id from tomori.players where name='さいばい')")
  let room = (await sync(name,id)).room
  let seq = 0
  async function check(move, ok = true) {
    const target = move.change ? JSON.stringify(move.change) : move.area ? move.area + ':' + move.target : move.target
    const reply = await sync(name,id,++seq,move.action,move.item,target)
    assert.equal(reply.accepted,ok,JSON.stringify(move))
    const next = apply(room,move)
    assert.equal(next !== room,ok)
    assert.deepEqual(reply.room,next)
    room = next
  }
  const garden = (change, ok) => check({action:'life',item:change.op,change},ok)
  await check({action:'buy',item:'pot',target:'12'})
  const wait = 7.5 * 60_000
  const at = Date.now() - 3 * wait
  for (const [seed,item,who] of [['berrySeed','berry','tomori'],['sunflowerSeed','sunflower','muffin']]) {
    const plant = {seed,pot:'pot'}
    await check({action:'buy',item:seed,target:String(seeds[seed].price)})
    await check({action:'buy',item:seed,target:String(seeds[seed].price)})
    await check({action:'give',item:seed,target:who},false)
    await check({action:'place',item:'pot',target:'bag',area:'garden'})
    await garden({...plant,op:'sow'},false)
    await check({action:'place',item:'pot',target:'left',area:'garden'})
    await garden({...plant,op:'sow'})
    await garden({...plant,op:'sow'},false)
    assert.equal(room.bag[seed],1)
    await garden({...plant,op:'harvest',at},false)
    await garden({...plant,op:'water',at})
    await garden({...plant,op:'water',at:at + wait - 1},false)
    await check({action:'place',item:'pot',target:'right',area:'garden'})
    await garden({...plant,op:'water',at:at + wait})
    await garden({...plant,op:'harvest',at:at + 2 * wait - 1},false)
    const harvest = {...plant,op:'harvest',at:at + 2 * wait}
    await garden(harvest)
    const duplicate = await sync(name,crypto.randomUUID(),1,'life','harvest',JSON.stringify(harvest))
    assert.equal(duplicate.accepted,false)
    assert.equal(duplicate.room.bag[item],seeds[seed].yield)
    await check({action:'give',item,target:who})
    assert.equal(room.bag[item],seeds[seed].yield - 1)
    assert.deepEqual(condition(room,who),item === 'berry' ? {hunger:0,happiness:75} : {hunger:40,happiness:95})
  }
})

test('動物3匹の空腹と幸せは個別に変わり、おやつも手作りも口を汚さない', async () => {
  const name = 'どうぶつ'
  const id = crypto.randomUUID()
  await sync(name,id)
  await db.exec(`update tomori.rooms set bag='{"cake":3,"sunflower":3}',care_at=now()-interval '2 hours'
    where save_key=(select room_id from tomori.players where name='どうぶつ')`)
  let room = (await sync(name,id)).room
  let seq = 0
  for (const who of ['elephant','zebra','koala']) {
    assert.deepEqual(condition(room,who),{hunger:44,happiness:58})
    const work = {kind:'flan',dish:{color:0,shape:0},id:who,at:100}
    const moves = [
      {action:'give',item:'cake',target:who},
      {action:'give',item:'sunflower',target:who},
      {action:'life',item:'save',change:{op:'save',work}},
      {action:'life',item:'eat',change:{op:'eat',id:who,who}},
    ]
    for (const move of moves) {
      const reply = await sync(name,id,++seq,move.action,move.item,move.target ?? JSON.stringify(move.change))
      assert.equal(reply.accepted,true)
      room = apply(room,move)
      assert.deepEqual(reply.room,room)
      assert.equal(room.life?.looks?.[who]?.dirty,undefined)
    }
    assert.deepEqual(condition(room,who),{hunger:0,happiness:100})
  }
})

test('かぐこうじょうは正しい配置・色・価格を確認して1回だけ購入し、色を保って配置する', async () => {
  const { products, assemble, pattern, materials, cost, place, empty } = await import('../src/games/workshop/recipes.ts')
  const { furniture } = await import('../src/room/balance.ts')
  assert.equal(products.length,15)
  assert.equal(place(place(empty,0,'W'),5,0),place(empty,5,'W'))
  assert.equal(place(place(empty,1,'F'),1,'.'),empty)
  const name = 'こうじょう'
  const device = crypto.randomUUID()
  await sync(name,device)
  await db.exec("update tomori.rooms set coins=1000 where save_key=(select room_id from tomori.players where name='こうじょう')")
  let room = (await sync(name,device)).room
  let seq = 0
  async function craft(change,ok) {
    const reply = await sync(name,device,++seq,'life','craft',JSON.stringify(change))
    const next = apply(room,{action:'life',item:'craft',change})
    assert.equal(reply.accepted,ok)
    assert.equal(next !== room,ok)
    assert.deepEqual(reply.room,next)
    room = next
  }
  for (const product of products.filter(id=>!['tank','piano'].includes(id))) {
    const board = pattern(product)
    assert.equal(board.length,16)
    assert.ok([...board].every(id => id === '.' || id in materials))
    assert.equal(assemble(board),product)
    const price = cost(product)
    assert.ok(price < furniture[product].price && furniture[product].price - price === 4)
    const change = {op:'craft',product,board,price,paint:'blue'}
    await craft({...change,price:1},false)
    await craft({...change,board:empty},false)
    await craft({...change,paint:'unknown'},false)
    assert.equal(apply({...room,coins:0},{action:'life',item:'craft',change}).bag[product],undefined)
    const before = room.coins
    await craft(change,true)
    assert.equal(room.coins,before-price)
    await craft({...change,price:price+1},false)
    const reply = await sync(name,device,++seq,'place',product,'garden:backA')
    room = apply(room,{action:'place',item:product,target:'backA',area:'garden'})
    assert.deepEqual(reply.room,room)
    assert.equal(room.life.rooms.garden.backA,product)
    assert.equal(room.life.paints[product],'blue')
  }
})

test('持ち物の配達で定価だけを受け取り、再送・二重売却・使用中の品を拒否する', async () => {
  const name = 'もちもの'
  const id = crypto.randomUUID()
  await sync(name,id)
  await db.exec(`update tomori.rooms set coins=100,bag='{"berry":2,"pot":1,"pilot":1,"sofa":1,"berrySeed":1}',
    life='{"rooms":{"garden":{"left":"pot"}},"crops":{"pot":{"seed":"berrySeed","readyAt":0,"watered":0}}}',
    outfits='{"purin":"pilot"}',furniture='{"right":"sofa"}'
    where save_key=(select room_id from tomori.players where name='もちもの')`)
  let room = (await sync(name,id)).room
  let seq = 0
  async function check(move,ok=true) {
    const target = move.change ? JSON.stringify(move.change) : move.area ? move.area+':'+move.target : move.target
    const args = [name,id,++seq,move.action,move.item,target]
    const reply = await sync(...args)
    assert.equal(reply.accepted,ok,JSON.stringify(move))
    const next = apply(room,move)
    assert.equal(next !== room,ok)
    assert.deepEqual(reply.room,next)
    assert.deepEqual((await sync(...args)).room,next)
    room = next
  }
  const ship = (item,price,ok) => check({action:'ship',item,target:String(price)},ok)
  const change = c => check({action:'life',item:c.op,change:c})
  await ship('berry',13,false)
  await ship('berry',items.berry.price)
  assert.equal(room.bag.berry,1)
  assert.equal(room.coins,100+items.berry.price)
  await ship('berry',items.berry.price)
  await ship('berry',items.berry.price,false)
  await ship('pilot',45,false)
  await ship('sofa',items.sofa.price,false)
  await check({action:'place',item:'pot',target:'bag',area:'garden'})
  await ship('pot',12,false)
  await change({op:'save',work:{kind:'photo',id:'before',at:1,area:'living',outfits:room.outfits,furniture:room.furniture}})
  await check({action:'dress',item:'usual',target:'purin'})
  await check({action:'place',item:'sofa',target:'bag',area:'living'})
  await ship('pilot',45)
  await ship('sofa',items.sofa.price)
  await change({op:'restore',id:'before'})
  assert.deepEqual(room.outfits,{})
  assert.deepEqual(room.furniture,{})
  const { pattern,cost } = await import('../src/games/workshop/recipes.ts')
  const craft = {op:'craft',product:'pool',board:pattern('pool'),paint:'pink',price:cost('pool')}
  const before = room.coins
  await change(craft)
  await ship('pool',items.pool.price)
  assert.equal(room.coins,before+4)
  assert.equal(room.life.paints.pool,undefined)
  await change(craft)
  await ship('pool',items.pool.price)
  assert.equal(room.coins,before+8)
})

test('コインだけの時も参加者のお世話を更新し、当たりの時だけアイテムを増やす', async () => {
  const id = crypto.randomUUID()
  const name = 'おまけ'
  let room = (await sync(name,id)).room
  let seq = 0
  for (const bonus of [false,true,false]) {
    const reply = await sync(name,id,++seq,'earn','star',bonus ? 'study:solo' : 'study:solo:coins')
    room = apply(room,{action:'earn',item:'star',target:'study',partner:'solo',bonus})
    assert.deepEqual(reply.room,room)
    assert.equal(room.coins,10 + seq*5)
    assert.equal(room.bag.star ?? 0,seq === 1 ? 0 : 1)
  }
})

test('同じ家具を複数購入し、配置、色、配送、鉢の中身を個別に保存する', async () => {
  const { pattern,cost } = await import('../src/games/workshop/recipes.ts')
  const name = 'ふたつ'
  const id = crypto.randomUUID()
  await sync(name,id)
  await db.exec("update tomori.rooms set coins=500 where save_key=(select room_id from tomori.players where name='ふたつ')")
  let room = (await sync(name,id)).room
  let seq = 0
  async function check(move, ok=true) {
    const target = move.change ? JSON.stringify(move.change) : move.area ? move.area+':'+move.target : move.target
    const args = [name,id,++seq,move.action,move.item,target]
    const reply = await sync(...args)
    const next = apply(room,move)
    assert.equal(next !== room,ok,JSON.stringify(move))
    assert.equal(reply.accepted,ok,JSON.stringify(move))
    assert.deepEqual(reply.room,next)
    assert.deepEqual((await sync(...args)).room,next)
    room = next
  }
  const life = change => check({action:'life',item:change.op,change})
  const place = (item,target,area='living') => check({action:'place',item,target,area})
  for (const paint of ['blue','pink']) await life({op:'craft',product:'pool',paint,board:pattern('pool'),price:cost('pool')})
  assert.equal(room.bag.pool,2)
  await place('pool','left')
  await place('pool#2','right')
  assert.deepEqual(room.furniture,{left:'pool',right:'pool#2'})
  await life({op:'save',work:{kind:'layout',id:'two',at:1,area:'living',furniture:room.furniture,outfits:{}}})
  await place('pool#2','left','garden')
  await place('pool','bag')
  await check({action:'ship',item:'pool',target:String(items.pool.price)})
  assert.deepEqual(room.life.paints,{'pool#2':'pink'})
  await life({op:'restore',id:'two'})
  assert.deepEqual(room.furniture,{right:'pool#2'})
  await check({action:'buy',item:'pool',target:String(items.pool.price)})
  await place('pool#2','bag')
  await check({action:'ship',item:'pool#2',target:String(items.pool.price)})
  assert.equal(room.bag.pool,1)
  await check({action:'place',item:'pool#2',target:'right'},false)
  for (const item of ['pot','pot','pot']) await check({action:'buy',item,target:'12'})
  assert.equal(room.bag.pot,3)
  for (const [pot,slot,seed] of [['pot','left','berrySeed'],['pot#2','right','tulipSeed']]) {
    await place(pot,slot,'garden')
    await check({action:'buy',item:seed,target:String(seeds[seed].price)})
    await life({op:'sow',pot,seed})
  }
  await check({action:'ship',item:'pot#3',target:'12'})
  assert.equal(room.life.crops.pot.seed,'berrySeed')
  assert.equal(room.life.crops['pot#2'].seed,'tulipSeed')
})

test('料理は全工程と食材がそろった時だけ保存し、1個ずつ食べたり配達したりできる', async () => {
  const { dishes, items } = await import('../src/room/balance.ts')
  const { shippingList } = await import('../src/room/model.ts')
  const name = 'きっちん'
  const id = crypto.randomUUID()
  await sync(name,id)
  await db.exec("update tomori.rooms set coins=500 where save_key=(select room_id from tomori.players where name='きっちん')")
  let room = (await sync(name,id)).room
  let seq = 0
  async function check(move, ok=true) {
    const target = move.change ? JSON.stringify(move.change) : move.target
    const args = [name,id,++seq,move.action,move.item,target]
    const next = apply(room,move)
    assert.equal(next !== room,ok,JSON.stringify(move))
    const reply = await sync(...args)
    assert.equal(reply.accepted,ok,JSON.stringify(move))
    assert.deepEqual(reply.room,next)
    assert.deepEqual((await sync(...args)).room,next)
    room = next
  }
  const cook = (dish,steps,ok) => check({action:'life',item:'cook',change:{op:'cook',dish,steps}},ok)
  await cook('unknown',['mix'],false)
  for (const [dish,{ingredients,steps,price}] of Object.entries(dishes)) {
    const start = room.coins
    assert.equal(new Set(ingredients).size,ingredients.length)
    for (const item of ingredients) {
      await cook(dish,steps,false)
      await check({action:'buy',item,target:String(items[item].price)})
    }
    await cook(dish,steps.slice(0,-1),false)
    await cook(dish,[...steps].reverse(),false)
    await cook(dish,steps)
    assert.equal(room.bag[dish],1)
    assert.ok(ingredients.every(item => room.bag[item] === 0))
    assert.ok(shippingList(room).includes(dish))
    await cook(dish,steps,false)
    await check({action:'ship',item:dish,target:String(price)})
    assert.ok(room.coins > start)
    assert.equal(room.bag[dish],0)
  }
  for (let i=0; i<2; i++) {
    await check({action:'buy',item:'apple',target:String(items.apple.price)})
    await cook('bakedApple',dishes.bakedApple.steps)
  }
  assert.equal(room.bag.bakedApple,2)
  await check({action:'give',item:'bakedApple',target:'koala'})
  assert.equal(room.bag.bakedApple,1)
  assert.deepEqual(condition(room,'koala'),{hunger:0,happiness:75})
})

test('手づくりのおやつ、棚と配達は同じ在庫を使う。再送・別端末・写真も照合する', async () => {
  const name = 'いちば'
  const device = crypto.randomUUID()
  const other = crypto.randomUUID()
  let seq = 0
  let room = (await sync(name,device)).room
  async function check(command, ok = true) {
    const {action,item,change,workId,target} = command
    const input = change ? JSON.stringify(change) : workId ? target + ':' + workId : target
    const reply = await sync(name,device,++seq,action,item,input)
    assert.equal(reply.accepted,ok,JSON.stringify(command))
    const next = apply(room,command)
    assert.equal(next !== room,ok)
    assert.deepEqual(reply.room,next)
    room = next
    const retry = await sync(name,device,seq,action,item,input)
    assert.deepEqual(retry.room,room)
    assert.deepEqual((await sync(name,other)).room,room)
  }
  const act = (change,ok) => check({action:'life',item:change.op,change},ok)
  const work = {kind:'flan',id:'pink',at:1,dish:{color:1,shape:1}}
  await act({op:'bake',work,supply:'milk'},false)
  await act({op:'produce',work},false)
  const stock = plan => act({op:'stock',...restock(room.life?.materials,requirements(plan))})
  await act({op:'stock',order:{W:8},price:32},false)
  await act({op:'stock',order:{egg:1},price:1},false)
  await act({op:'stock',order:{egg:-1},price:-2},false)
  await act({op:'stock',order:{unknown:1},price:1},false)
  await act({op:'stock',order:{egg:1},price:2})
  await stock(work)
  assert.equal(room.coins,4)
  await act({op:'produce',work})
  await act({op:'produce',work},false)
  assert.equal(room.bag.flan,1)
  assert.equal(room.life.materials.egg,0)
  await act({op:'list',item:'flan',slot:'middle'})
  await act({op:'list',item:'flan',slot:'left'},false)
  await act({op:'list',item:'flan',slot:'middle',remove:true})
  await act({op:'list',item:'flan',slot:'middle'})
  await check({action:'ship',item:'flan',target:'10',workId:'wrong'},false)
  await check({action:'ship',item:'flan',target:'10',workId:'pink'})
  assert.equal(room.coins,14)
  assert.deepEqual(room.life.stall,{})
  assert.equal(room.life.works[0].eaten,true)
  await act({op:'eat',id:'pink',who:'tomori'},false)
  assert.equal((await sync(name,other,1,'ship','flan','10:pink')).accepted,false)
  await check({action:'buy',item:'berry',target:String(items.berry.price)})
  await act({op:'divide',item:'berry'})
  await act({op:'divide',item:'berry'},false)
  const sweet = {kind:'sweet',id:'red',line:[null,'donut','berry','berry'],at:2}
  await stock(sweet)
  await act({op:'produce',work:{...sweet,line:[null]}},false)
  await act({op:'produce',work:{...sweet,line:['donut','donut']}},false)
  await act({op:'produce',work:sweet})
  assert.equal(room.bag.donut,1)
  assert.equal(room.bag.berry,0)
  assert.equal(room.life.materials.berry,4)
  await check({action:'ship',item:'donut',target:'12'})
  await stock(sweet)
  await act({op:'produce',work:{...sweet,id:'blue'}})
  await act({op:'eat',id:'blue',who:'muffin'})
  assert.equal(room.bag.donut,0)
  await act({op:'eat',id:'red',who:'muffin'},false)
  for(let i=0;i<6;i++) await check({action:'earn',item:'star',target:'study'})
  const plan = { kind:'furniture', product:'bench' }
  const build = {op:'build',product:'bench',board:'....WWWWW..WW..W',paint:'pink'}
  await act(build,false)
  await stock(plan)
  await act({...build,board:'.'.repeat(16)},false)
  await act(build)
  await act(build,false)
  assert.equal(room.life.materials.W,0)
  assert.equal(room.life.paints.bench,'pink')
  await act({op:'list',item:'bench',slot:'left'})
  await check({action:'place',item:'bench',target:'left'})
  assert.deepEqual(room.life.stall,{})
  await act({op:'list',item:'bench',slot:'left'},false)
  await check({action:'ship',item:'bench',target:String(items.bench.price)},false)
})

test('お気に入りで満杯でも完成品は持ち物へ入る', async () => {
  const name = 'いっぱい'
  const device = crypto.randomUUID()
  await sync(name,device)
  const works = Array.from({length:60},(_,i) => ({id:String(i),at:i,kind:'snow',size:5,favorite:true}))
  await db.query('update tomori.rooms set life=$1 where save_key=(select room_id from tomori.players where name=$2)',
    [JSON.stringify({works,materials:{sponge:1,choco:1,box:1}}),name])
  const before = (await sync(name,device)).room
  const change = {op:'produce',work:{kind:'sweet',id:'new',line:['sponge','choco'],at:62}}
  const reply = await sync(name,device,1,'life','produce',JSON.stringify(change))
  assert.equal(reply.accepted,true)
  assert.deepEqual(reply.room.life.works,works)
  assert.equal(reply.room.bag.cake,1)
  assert.deepEqual(reply.room,apply(before,{action:'life',item:'produce',change}))
})

test('投資経済：旧残高保持、注文、売れ残り、設備、製作物で建設、再送をDBと一致させる', async()=>{
  const name='経済テスト',device=crypto.randomUUID(),other=crypto.randomUUID()
  const {pattern}=await import('../src/games/workshop/recipes.ts')
  const {buyers}=await import('../src/room/economy.ts')
  const {bakedItem}=await import('../src/room/market.ts')
  await sync(name,device)
  await db.query(`update tomori.rooms set coins=2000,bag='{"flan":4,"cake":4,"donut":4,"banana":4,"carrot":4,"apple":4}',life='{"materials":{"W":100,"F":100,"C":100,"M":100,"B":100,"egg":8,"milk":8,"sugar":8,"box":4,"sponge":4,"cream":4,"star":4}}' where save_key=(select room_id from tomori.players where name=$1)`,[name])
  let room=(await sync(name,device)).room,seq=0
  async function command(change,accepted=true){
    const m={action:'life',item:change.op,change}, before=room, expect=apply(room,m)
    const args=[name,device,++seq,'life',change.op,JSON.stringify(change)]
    const actual=await sync(...args)
    assert.equal(actual.accepted,accepted,JSON.stringify(change));assert.equal(expect!==before,accepted,JSON.stringify(change));assert.deepEqual(actual.room,expect,JSON.stringify(change));assert.deepEqual((await sync(...args)).room,expect);room=expect
  }
  async function ship(item,buyer,mode,accepted=true){const target=String(items[item].price),m={action:'ship',item,target,buyer,mode};const expected=apply(room,m);const reply=await sync(name,device,++seq,'ship',item,`${target}::${buyer}:${mode}`);assert.equal(reply.accepted,accepted);assert.deepEqual(reply.room,expected);room=expected}
  await command({op:'economyRefresh'});assert.equal(room.coins,2000);assert.equal(room.bag.cake,4)
  await command({op:'economyRefresh'},false)
  const who=buyers.find(w=>room.bag[room.life.economy.orders[w].item]);const item=room.life.economy.orders[who].item
  await ship(item,who,'order',false)
  await command({op:'economyAccept',who,item});await ship(item,who,'order');await ship(item,who,'order',false)
  const legacy=await sync(name,device,++seq,'ship','cake',String(items.cake.price));assert.equal(legacy.accepted,false);assert.deepEqual(legacy.room,room)
  await command({op:'economyBuy',id:'tools',price:1},false)
  await command({op:'economyBuy',id:'tools',price:100});await command({op:'economyBuy',id:'tools',price:100},false)
  await command({op:'economyBuy',id:'bench',price:250})
  await command({op:'build',product:'bench',board:pattern('bench'),paint:'red',quantity:2});assert.equal(room.bag.bench,2)
  assert.equal(room.life.paints['bench#2'],'red')
  await command({op:'economyBuild',id:'picnic',price:400});assert.equal(room.bag.bench,0);assert.equal(room.life.economy.buildings.picnic,true)
  await command({op:'economyBuild',id:'picnic',price:400},false)
  await command({op:'economyBuild',id:'splash',price:800},false)
  await command({op:'build',product:'tank',board:pattern('tank'),paint:'plain'});assert.equal(room.bag.tank,1)
  await command({op:'economyBuy',id:'machine',price:300});const project={kind:'sweet',line:['sponge','cream','sponge','cream','star',null],at:100,id:'premium'}
  assert.equal(bakedItem(project,true),'partyCake');await command({op:'produce',work:project});assert.equal(room.bag.partyCake,1)
  const snapshot=await sync(name,other);assert.deepEqual(snapshot.room,room)
})

test('時間と遊びの経過で注文を更新し、確約した注文は保持、来店時だけ定価販売', async()=>{
  const name='需要テスト',device=crypto.randomUUID(),other=crypto.randomUUID()
  const {buyers}=await import('../src/room/economy.ts')
  await sync(name,device)
  let room=(await sync(name,device)).room,seq=0
  async function cmd(change,ok=true){const reply=await sync(name,device,++seq,'life',change.op,JSON.stringify(change));const expected=apply(room,{action:'life',item:change.op,change});assert.equal(reply.accepted,ok);assert.deepEqual(reply.room,expected);room=expected}
  await cmd({op:'economyRefresh'});const who=buyers[0],order=room.life.economy.orders[who],round=room.life.economy.round
  await cmd({op:'economyAccept',who,item:order.item})
  for(let i=0;i<3;i++){const reply=await sync(name,device,++seq,'earn','star','study::coins');room=apply(room,{action:'earn',item:'star',target:'study',bonus:false});assert.deepEqual(reply.room,room)}
  await cmd({op:'economyRefresh'});assert.equal(room.life.economy.round,round+1);assert.deepEqual(room.life.economy.orders[who],{...order,accepted:true})
  await db.query("update tomori.rooms set care_at=now()-interval '2 hours' where save_key=(select room_id from tomori.players where name=$1)",[name]);room=(await sync(name,device)).room
  // Shift the persistent round back to emulate an older saved demand snapshot.
  await db.query("update tomori.rooms set life=jsonb_set(life,'{economy,round}',to_jsonb((life#>>'{economy,round}')::bigint-2)) where save_key=(select room_id from tomori.players where name=$1)",[name]);room=(await sync(name,device)).room
  await cmd({op:'economyRefresh'});assert.deepEqual(room.life.economy.orders[who],{...order,accepted:true})
  const shopper=buyers[1], item=room.life.economy.visits[shopper],price=items[item].price
  await db.query("update tomori.rooms set bag=jsonb_set(bag,array[$2::text], '1') where save_key=(select room_id from tomori.players where name=$1)",[name,item]);room=(await sync(name,device)).room
  await cmd({op:'list',slot:'left',item})
  const wrong=await sync(name,device,++seq,'ship',item,`${price}::${shopper}:order`);assert.equal(wrong.accepted,false);assert.deepEqual(wrong.room,room)
  const reply=await sync(name,device,++seq,'ship',item,`${price}::${shopper}:shop`);room=apply(room,{action:'ship',item,target:String(price),buyer:shopper,mode:'shop'});assert.equal(reply.accepted,true);assert.deepEqual(reply.room,room)
  const double=await sync(name,other,1,'ship',item,`${price}::${shopper}:shop`);assert.equal(double.accepted,false);assert.deepEqual(double.room,room)
})
