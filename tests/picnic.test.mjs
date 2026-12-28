import test from 'node:test'
import assert from 'node:assert/strict'
import { picnicTable } from '../src/room/picnic.ts'
import { initial, apply, condition } from '../src/room/model.ts'

test('公園で並べただけでは消費せず、同じ食べ物を在庫より多く並べられない', () => {
  const bag = { berry:1, bear:1 }
  const plates = { tomori:'berry', purin:'berry', muffin:'bear' }
  const group = Object.keys(plates)
  const table = picnicTable(bag,group,plates)
  assert.equal(table.remaining.berry,0)
  assert.deepEqual(bag,{berry:1,bear:1})
  assert.deepEqual(table.meals,[{action:'give',target:'tomori',item:'berry'}])
  assert.deepEqual(picnicTable({},group,plates).meals,[])
  assert.deepEqual(picnicTable(bag,group,{}).remaining,bag)
})

test('ピクニックで参加者だけが食べ、手作りの品も棚と作品集に反映する', () => {
  const room = {...initial,bag:{flan:1,berry:2},life:{stall:{left:'flan'},
    works:[{kind:'flan',stock:'flan',id:'one',dish:{shape:1,color:0},at:1}]}}
  const {meals} = picnicTable(room.bag,['tomori','purin'],{tomori:'berry',purin:'flan',koala:'berry'})
  const after = meals.reduce(apply,room)
  assert.deepEqual(after.bag,{flan:0,berry:1})
  assert.equal(after.life.works[0].eaten,true)
  assert.deepEqual(after.life.stall,{})
  for (const who of ['tomori','purin']) assert.deepEqual(condition(after,who),{hunger:0,happiness:75})
  assert.deepEqual(condition(after,'koala'),condition(room,'koala'))
})
