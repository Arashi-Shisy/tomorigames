import test from 'node:test'
import assert from 'node:assert/strict'
import { initial } from '../src/room/model.ts'
import { emptyHouse, guestRoom, invite, leave, neighbors, stay } from '../src/room/guests.ts'
import { relocate, settle, advanceVisit, startIdleVisit, startVisit } from '../src/room/visits.ts'

const furniture = { left: 'sofa', right: 'plant', backB: 'bench', frontC: 'futon' }

test('家具がない部屋では誰も家具を使いに行かない', () => {
  assert.deepEqual(startIdleVisit({}, initial.furniture), {})
})

test('3人が異なる家具を使い、ひとりが移動しても残りの利用時間を維持する', () => {
  const first = startVisit({}, 'tomori', 'left', furniture, true)
  const second = startVisit(first, 'purin', 'backB', furniture, true)
  const all = startVisit(second, 'muffin', 'frontC', furniture, true)
  assert.equal(all.tomori, first.tomori)
  assert.equal(all.purin, second.purin)
  assert.equal(startVisit(all, 'purin', 'left', furniture, false), all)
  const moved = startVisit(all, 'purin', 'right', furniture, false)
  assert.equal(moved.purin.phase, 'walk')
  assert.equal(advanceVisit(moved, 'purin', all.purin, false, false), moved)
  assert.equal(moved.tomori, first.tomori)
  assert.equal(moved.muffin, all.muffin)
  const removed = advanceVisit(moved, 'tomori', moved.tomori, false, true)
  assert.equal(removed.tomori, undefined)
  assert.equal(removed.muffin, all.muffin)
  assert.equal(removed.purin, moved.purin)
})

test('自動移動では歩いている子の行き先も予約し、空きがなくなったら待つ', () => {
  const first = startVisit({}, 'tomori', 'left', furniture, false)
  assert.equal(startIdleVisit(first, { left: 'sofa' }), first)
  const all = startIdleVisit(startIdleVisit(first, furniture), furniture)
  assert.equal(new Set(Object.values(all).map(v => v.slot)).size, 3)
  assert.equal(startIdleVisit(all, furniture), all)
  const using = advanceVisit(all, 'tomori', first.tomori, false, false)
  assert.equal(using.tomori.phase, 'use')
  const leaving = advanceVisit(using, 'tomori', using.tomori, false, false)
  assert.equal(leaving.tomori.phase, 'return')
  const done = advanceVisit(leaving, 'tomori', leaving.tomori, false, false)
  assert.equal(done.tomori, undefined)
  assert.equal(done.purin, all.purin)
  assert.equal(done.muffin, all.muffin)
})

test('招いた子だけが家に入り、呼び直しても重複せず、別々の時刻に街へ戻る', () => {
  assert.deepEqual(Object.values(emptyHouse.groups).flat(), [])
  const first = invite(emptyHouse,'purin','kitchen',100)
  const second = invite(first.guests,'muffin','kitchen',200)
  const third = invite(second.guests,'koala','kitchen',200)
  assert.deepEqual(third.guests.groups.kitchen,['purin','muffin'])
  assert.equal(third.area,'living')
  const again = invite(third.guests,'purin','living',300)
  assert.equal(again.area,'living')
  assert.deepEqual(again.guests.groups.living,['koala','purin'])
  assert.deepEqual(again.guests.groups.kitchen,['muffin'])
  const swapped = invite(again.guests,'muffin','living',400)
  assert.equal(swapped.area,'living')
  assert.deepEqual(swapped.guests.groups.living,['purin','muffin'])
  assert.deepEqual(swapped.guests.groups.kitchen,['koala'])
  assert.deepEqual(swapped.guests.until,third.guests.until)
  assert.deepEqual(leave(again.guests,stay+99),again.guests)
  const later = leave(again.guests,stay+100)
  assert.equal(guestRoom(later.groups,'purin'),undefined)
  assert.deepEqual(later.groups.kitchen,['muffin'])
  assert.deepEqual(leave(later,stay+200),emptyHouse)
  assert.deepEqual(invite(later,'purin','kitchen',stay+120).guests.groups.kitchen,['muffin','purin'])
})

test('招いた5人は部屋ごとに2人まで。家具と昼寝の途中では移動しない', () => {
  const { groups } = neighbors.reduce((state,who) => invite(state,who,'living',0).guests, emptyHouse)
  assert.deepEqual(Object.values(groups).flat().sort(), ['elephant','koala','muffin','purin','zebra'])
  assert.deepEqual(Object.values(groups).map(g => g.length).sort(), [1,2,2])
  const [resting] = groups.living
  const room = { ...initial, furniture, life:{ looks:{ [resting]:{sleeping:true} },
    rooms:{ kitchen:furniture, garden:{left:'pot',right:'plant',backB:'books'} } } }
  const visits = settle({}, room, groups, false, true)
  assert.equal(visits[resting], undefined)
  for (const area of ['kitchen','garden']) {
    const slots = groups[area].map(who => visits[who]?.slot).filter(Boolean)
    assert.equal(new Set(slots).size,slots.length)
    if (area === 'garden') assert.deepEqual(slots,['backB'])
    else assert.equal(slots.length,groups.kitchen.length)
  }
  const next = relocate(groups,visits,room)
  for (const area of Object.keys(groups)) {
    for (const who of groups[area]) if (visits[who] || who === resting) assert.ok(next[area].includes(who))
  }
  assert.notDeepEqual(relocate(groups,{},initial),groups)
})
