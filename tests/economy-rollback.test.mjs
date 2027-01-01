import test, {after} from 'node:test'
import assert from 'node:assert/strict'
import {PGlite} from '@electric-sql/pglite'
import {readFileSync,readdirSync} from 'node:fs'
const db=new PGlite();after(()=>db.close())
await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;`)
for(const file of readdirSync('supabase/migrations').filter(f=>f.endsWith('.sql')).sort())await db.exec(readFileSync('supabase/migrations/'+file,'utf8'))
const name='復旧テスト',device=crypto.randomUUID()
async function sync(seq=0,action='read',item=null,target=null){await db.exec('set role anon');try{const r=await db.query('select public.tomori_sync($1,$2,$3,$4,$5,$6) as result',[name,device,seq,action,item,target]);return r.rows[0].result}finally{await db.exec('reset role')}}
const life=(seq,change)=>sync(seq,'life',change.op,JSON.stringify(change))
test('撤回SQLは購入後の残高・在庫・作品・経済情報を残し旧版販売を復旧する',async()=>{
  await sync();await db.query(`update tomori.rooms set coins=2000,bag='{"cake":3,"bench":2,"partyCake":1}',life='{"copies":{"bench":["bench","bench#2"]},"paints":{"bench":"plain","bench#2":"plain"},"works":[{"id":"work","kind":"sweet","line":["sponge","cream","sponge","cream","star"],"at":1,"stock":"partyCake"}]}' where save_key=(select room_id from tomori.players where name=$1)`,[name]);
  assert.equal((await life(1,{op:'economyRefresh'})).accepted,true)
  assert.equal((await life(2,{op:'economyBuy',id:'store',price:500})).accepted,true)
  assert.equal((await life(3,{op:'list',slot:'extraLeft',item:'cake'})).accepted,true)
  assert.equal((await life(4,{op:'economyBuild',id:'picnic',price:400})).accepted,true)
  const before=(await sync()).room
  assert.equal(before.coins,1100);assert.equal(before.bag.bench,0)
  // A legacy client cannot bypass the active economy.
  assert.equal((await sync(5,'ship','cake','12')).accepted,false)
  await db.exec(readFileSync('supabase/rollback/20270101055316_disable_economy.sql','utf8'))
  const after=(await sync()).room
  assert.equal(after.coins,before.coins);assert.deepEqual(after.bag,before.bag);assert.deepEqual(after.furniture,before.furniture);assert.deepEqual(after.life.works,before.life.works);assert.deepEqual(after.life.economy,before.life.economy)
  assert.equal(after.life.stall.extraLeft,undefined)
  assert.equal((await db.query("select to_regprocedure('tomori.economy_refresh(jsonb,jsonb,timestamptz)') is null as gone")).rows[0].gone,true)
  const sold=await sync(6,'ship','cake','12');assert.equal(sold.accepted,true);assert.equal(sold.room.coins,1112);assert.equal(sold.room.bag.cake,2);assert.equal(sold.room.bag.partyCake,1)
  // Forward re-application requires a new reviewed migration; SQL is idempotent and saved economy is still available.
  await db.exec(readFileSync('supabase/migrations/20270101055315_game_balance.sql','utf8'));await db.exec(readFileSync('supabase/migrations/20270101055316_economy.sql','utf8'))
  const restored=(await sync()).room;assert.equal(restored.coins,1112);assert.equal(restored.life.economy.buildings.picnic,true);assert.equal(restored.life.economy.equipment.store,true);assert.equal(restored.bag.partyCake,1)
})
