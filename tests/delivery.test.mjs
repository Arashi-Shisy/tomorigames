import { apply, initial, gameReward } from '../src/room/model.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { addresses, start, route } from '../src/games/delivery/route.ts'

test('6軒の配達先へ積む・寄り道・ベル・手渡し・再開の順に進む', () => {
  assert.equal(addresses.length,6)
  for (const cargo of addresses) {
    const pack = route(start,{type:'pack',cargo,item:'pool',paint:'blue'})
    assert.equal(route(pack,{type:'give'}),pack)
    const drive = route(pack,{type:'load'})
    const wrong = route(drive,{type:'visit',address:(cargo+1)%6})
    assert.equal(wrong.hint,true)
    assert.equal(route(wrong,{type:'ring'}),wrong)
    const bell = route(wrong,{type:'visit',address:cargo})
    assert.equal(bell.stop.stage,'bell')
    const door = route(bell,{type:'ring'})
    assert.equal(door.stop.stage,'door')
    const thanks = route(door,{type:'give'})
    assert.deepEqual(thanks.stop,{stage:'thanks',cargo,item:'pool',paint:'blue'})
    assert.equal(route(thanks,{type:'give'}),thanks)
    assert.equal(route(door,{type:'reset'}),start)
  }
})

test('通常報酬は5%だけ品物付きで、それ以外も同じコインとお世話を反映する', () => {
  const outcomes = Array.from({length:100},(_,i) => apply(initial,gameReward('study',undefined,i/100)))
  assert.equal(outcomes.filter(room => room.bag.star === 1).length,5)
  for (const room of outcomes) {
    assert.equal(room.coins,initial.coins+5)
    assert.deepEqual(room.care,outcomes[0].care)
  }
})
