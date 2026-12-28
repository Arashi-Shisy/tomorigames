import test from 'node:test'
import assert from 'node:assert/strict'
import { activity, advanceDay, nextStop, orderFor, startDay } from '../src/room/townLife.ts'
import { initial } from '../src/room/model.ts'
import { doorstep, places, street } from '../src/streetsMap.ts'

test('好物や空腹、寂しさ、時刻に応じて立ち寄り先を決め、持ち物は使わない', () => {
  const day = startDay(0)
  const purin = day.find(p => p.who === 'purin')
  const choose = (room,hour = 14) => nextStop(purin,day,room,hour).id
  assert.equal(choose(initial,21),'visit/purin')
  assert.equal(choose(initial,7),'shop')
  assert.equal(choose(initial,12),'meal')
  const hungry = {...initial,care:{purin:{hunger:70,happiness:60}}}
  assert.equal(choose(hungry),'meal')
  assert.equal(choose({...initial,care:{purin:{hunger:10,happiness:35}}}),'park')
  const stall = {left:'bench',middle:'berry',right:'flan'}
  const shop = {...hungry,life:{stall},bag:{flan:1,bench:1,berry:1}}
  assert.equal(choose(shop),'market')
  assert.equal(orderFor(shop,'purin'),'flan')
  assert.equal(orderFor(shop,'muffin'),'berry')
  assert.equal(shop.bag.flan,1)
})

test('行き先に着くと休み、同じ場所の友達と会話する', () => {
  const day = startDay(0)
  const koala = day.find(p => p.who === 'koala')
  const friend = {...day[0],stop:{id:'market',side:1}}
  assert.match(activity(koala,[koala,friend],initial).text,/ゾウと おしゃべり/)
  assert.doesNotMatch(activity(koala,[koala],initial).text,/おしゃべり/)
  let state = day
  for (let step=0;step<400;step++) {
    const due = Math.min(...state.map(p => p.until))
    const next = advanceDay(state,initial,due)
    const occupied = new Set()
    next.forEach((person,i) => {
      const { stop,walk } = person
      assert.ok(places.some(p => p.id === stop.id))
      const spot = stop.id+stop.side
      assert.ok(!occupied.has(spot))
      occupied.add(spot)
      if (person === state[i]) return
      assert.notEqual(!!walk,!!state[i].walk)
      assert.ok(person.until > due)
      if (walk) {
        const {x,row} = doorstep(stop)
        assert.ok(walk.path.endsWith(x+' '+Math.round(street(x,row))))
        assert.notEqual(stop.id,state[i].stop.id)
      }
    })
    state = next
  }
})
