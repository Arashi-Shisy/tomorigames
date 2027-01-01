import test from 'node:test'
import assert from 'node:assert/strict'
import { apply, initial, household, condition, gifts, isFood } from '../src/room/model.ts'
import { careWishes, careNeeds, residentsNeedingCare, giftResponse, wishInterval } from '../src/room/careWants.ts'
const stamp=Date.parse('2027-01-01T00:00:00Z');const room={...initial,care_at:new Date(stamp).toISOString()}
test('希望は住人によって異なり、時刻を基準に幅のある品を選ぶ。再読み込みや買い物で変わらない',()=>{
  for(const who of household){const base=careWishes(room,who);assert.deepEqual(careWishes({...room,revision:100,coins:2000,bag:{flan:10}},who),base);assert.deepEqual(careWishes({...room,care_at:new Date(stamp+3600000).toISOString()},who),base);const choices=Array.from({length:12},(_,i)=>careWishes({...room,care_at:new Date(stamp+i*wishInterval).toISOString()},who));assert.ok(new Set(choices.map(c=>c.food)).size>=6);assert.ok(new Set(choices.map(c=>c.gift)).size>=5);assert.ok(choices.every(c=>isFood(c.food)&&!isFood(c.gift)&&c.gift in gifts));assert.ok(choices.some(c=>gifts[c.food].price>=20));assert.ok(choices.some(c=>gifts[c.food].price<=15));}
  assert.ok(new Set(household.map(who=>careWishes(room,who).food)).size>1)
})
test('空腹・幸福度の警告は個別に発生し、お世話で解消する。希望以外の品でも回復する',()=>{
  const hungry={...room,care:{purin:{hunger:70,happiness:35},muffin:{hunger:69,happiness:36},koala:{hunger:40,happiness:30}},bag:{flan:2,bear:2}}
  assert.deepEqual(residentsNeedingCare(hungry),['koala','purin']);assert.equal(careNeeds(hungry,'purin').hungry,true);assert.equal(careNeeds(hungry,'purin').lonely,true)
  const fed=apply(hungry,{action:'give',item:'flan',target:'purin'});assert.ok(condition(fed,'purin').hunger<70);assert.ok(condition(fed,'purin').happiness>35);assert.deepEqual(residentsNeedingCare(fed),['koala'])
  const cheered=apply(fed,{action:'give',item:'bear',target:'koala'});assert.deepEqual(residentsNeedingCare(cheered),[])
  for(const who of household){const wish=careWishes(room,who);assert.match(giftResponse(room,who,wish.food),/たべたかった/);assert.match(giftResponse(room,who,wish.gift),/ほしかった/)}
})
