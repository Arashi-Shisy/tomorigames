import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
import { apply, initial } from '../src/room/model.ts'
import { demandRound } from '../src/room/economy.ts'
import { treasureDemand, treasurePrice, treasureValue, vendingPending, vendingPrice, treasures } from '../src/room/investments.ts'

const db=new PGlite()
after(()=>db.close())
await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;`)
for(const f of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())await db.exec(readFileSync('supabase/migrations/'+f,'utf8'))
const name='投資テスト',device=crypto.randomUUID(),other=crypto.randomUUID()
async function sync(seq=0,change,dev=device){
  await db.exec('set role anon')
  try {
    const result=await db.query('select public.tomori_sync($1,$2,$3,$4,$5,$6) as result',[name,dev,seq,change?'life':'read',change?.op??null,change?JSON.stringify(change):null])
    return result.rows[0].result
  } finally {await db.exec('reset role')}
}
const move=(room,change)=>apply(room,{action:'life',item:change.op,change})
test('需要が多いほど価格が上がる。同じラウンドでは固定、全住人の需要に重複なし',async()=>{
  for(let round=0;round<42;round++){
    const wants=Object.keys(treasures).flatMap(id=>treasureDemand(round,id))
    assert.equal(wants.length,5);assert.equal(new Set(wants).size,5)
    assert.ok(Object.keys(treasures).some(id=>treasurePrice(round,id)!==treasurePrice(round+1,id)))
    for(const id of Object.keys(treasures)){
      const {rows}=await db.query('select tomori.treasure_price($1,$2) as price',[round,id])
      assert.equal(treasurePrice(round,id),rows[0].price)
      assert.equal(treasurePrice(round,id),treasures[id].base-40+20*treasureDemand(round,id).length)
    }
  }
  for(const id of Object.keys(treasures))assert.ok(new Set(Array.from({length:7},(_,r)=>treasurePrice(r,id))).size>1)
})
test('既存セーブ、自販機、需要変動、別端末と再送、切り戻しを検証',async()=>{
  await sync()
  await db.query(`update tomori.rooms set coins=2000,bag='{"cake":3,"bench":1}',furniture='{"left":"bench"}',life='{"paints":{"bench":"plain"},"works":[{"id":"art","kind":"drawing","strokes":[],"at":1}]}'
    where save_key=(select room_id from tomori.players where name=$1)`,[name])
  let room=(await sync()).room
  const before=structuredClone(room)
  let seq=0
  async function valid(change){
    const local=move(room,change), reply=await sync(++seq,change)
    assert.equal(reply.accepted,true,change.op)
    assert.deepEqual(reply.room,local,change.op)
    room=reply.room
    return reply
  }
  async function reject(change,dev=device,sequence=seq+1){
    const reply=await sync(sequence,change,dev)
    assert.equal(reply.accepted,false,change.op)
    assert.deepEqual(reply.room,room)
    if(dev===device)seq=sequence
  }
  await valid({op:'economyRefresh'})
  await reject({op:'vendingInstall',price:1})
  assert.equal(move({...room,coins:499},{op:'vendingInstall',price:500}).coins,499)
  await valid({op:'vendingInstall',price:vendingPrice})
  assert.equal(room.coins,1500)
  assert.equal(vendingPending(demandRound(room),room.life.investments.vending).amount,0)
  await reject({op:'vendingInstall',price:500},other,1)
  const buy={op:'treasureBuy',id:'jewel',price:treasurePrice(demandRound(room),'jewel')}
  await reject({...buy,price:1})
  const bought=await valid(buy)
  assert.equal(room.coins,1500-buy.price)
  assert.equal(treasureValue(room),buy.price)
  assert.deepEqual((await sync(seq,buy)).room,bought.room)
  await reject(buy,other,2)
  // Run three actual reward RPCs; the game's own clock advances, while a held
  // treasure does not mint or spend any extra coins.
  const previousRound=demandRound(room),previousCash=room.coins
  for(let i=0;i<3;i++){
    const change={action:'earn',item:'star',target:'study',bonus:false}
    const local=apply(room,change)
    await db.exec('set role anon')
    let reply
    try{reply=(await db.query('select public.tomori_sync($1,$2,$3,$4,$5,$6) as result',[name,device,++seq,'earn','star','study:both:coins'])).rows[0].result}
    finally{await db.exec('reset role')}
    assert.equal(reply.accepted,true);assert.deepEqual(reply.room,local);room=reply.room
  }
  assert.equal(demandRound(room),previousRound+1);assert.equal(room.coins,previousCash+15)
  assert.deepEqual(room.life.investments.treasures.jewel,bought.room.life.investments.treasures.jewel)
  const held=room.life.investments.treasures.jewel
  // Move elapsed time by 30 hours; prices change without changing coins or inventory.
  await db.query(`update tomori.rooms set care_at=care_at-interval '30 hours',
    life=jsonb_set(life,'{investments,vending,through}',to_jsonb((life#>>'{investments,vending,through}')::bigint-30)) where save_key=(select room_id from tomori.players where name=$1)`,[name])
  room=(await sync()).room
  const pending=vendingPending(demandRound(room),room.life.investments.vending)
  assert.equal(pending.amount,240)
  assert.equal(room.coins,1515-buy.price)
  await reject({op:'vendingCollect',...pending,amount:999999})
  await valid({op:'vendingCollect',...pending})
  assert.equal(room.coins,1755-buy.price)
  await reject({op:'vendingCollect',...pending},other,3)
  assert.equal(vendingPending(demandRound(room),room.life.investments.vending).amount,0)
  const price=treasurePrice(demandRound(room),'jewel')
  const sale={op:'treasureSell',id:'jewel',price,boughtRound:held.round,paid:held.paid}
  await reject({...sale,price:price+20})
  await reject({...sale,boughtRound:held.round-1})
  await valid(sale)
  await reject(sale,other,4)
  assert.equal(treasureValue(room),0)
  assert.equal(room.coins,1755-buy.price+price)
  await valid({op:'treasureBuy',id:'painting',price:treasurePrice(demandRound(room),'painting')})
  const saved=structuredClone(room)
  assert.deepEqual(room.bag,before.bag);assert.deepEqual(room.furniture,before.furniture);assert.deepEqual(room.life.works,before.life.works)
  assert.deepEqual((await sync(0,null,other)).room,saved)
  await db.exec(readFileSync('supabase/rollback/20270101103527_disable_investments.sql','utf8'))
  assert.deepEqual((await sync()).room,saved)
  await reject({op:'treasureBuy',id:'crown',price:treasurePrice(demandRound(room),'crown')})
  await db.exec(readFileSync('supabase/migrations/20270101103527_investments.sql','utf8'))
  assert.deepEqual((await sync()).room,saved)
})
test('時間を進めても未回収収益は有限、買値と現金は変えない',()=>{
  const round=1000, vending={through:round,earned:10}
  assert.equal(vendingPending(round,vending).amount,0)
  assert.equal(vendingPending(round+1000000,vending).amount,240)
  assert.equal(vendingPending(round+1000000,vending).through,round+24)
  assert.equal(move(initial,{op:'vendingInstall',price:500}),initial)
})
