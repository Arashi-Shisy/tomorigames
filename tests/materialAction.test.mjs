import test from 'node:test'
import assert from 'node:assert/strict'
import {createMaterialActionGate} from '../src/room/materialAction.ts'

test('購入や製作で例外が出てもロックを解除し、失敗を成功扱いしない',async()=>{
  const gate=createMaterialActionGate()
  assert.equal(await gate.run(async()=>{throw Error('stock failed')}),'failed')
  assert.equal(gate.pending,false)
  assert.equal(await gate.run(async()=>true,async()=>{throw Error('build failed')}),'failed')
  assert.equal(gate.pending,false)
  assert.equal(await gate.run(async()=>true,async()=>false),'failed')
  assert.equal(await gate.run(async()=>false,()=>{assert.fail('must not build')}),'failed')
  assert.equal(await gate.run(async()=>true,async()=>true),'done')
})
test('処理中に閉じて開き直しても購入を重複実行せず、閉じたら次の製作を始めない',async()=>{
  const gate=createMaterialActionGate();let resolve, cancel=false, paid=0, built=0
  const pending=gate.run(async()=>{paid++;return new Promise(r=>{resolve=r})},()=>{built++},()=>cancel)
  assert.equal(gate.pending,true)
  assert.equal(await gate.run(async()=>{paid++;return true}),'busy')
  cancel=true;resolve(true);assert.equal(await pending,'cancelled');assert.equal(paid,1);assert.equal(built,0);assert.equal(gate.pending,false)
  assert.equal(await gate.run(async()=>true,()=>{built++}),'done');assert.equal(built,1)
})
