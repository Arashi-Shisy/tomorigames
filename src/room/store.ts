import { picnicTable, type Plates } from './picnic'
import type { Resident } from './model'
import { bakedItem, type Batch } from './market'
import { items } from './balance'
import type { Change, Creation } from './life'
import { createStore, get, keys, update } from 'idb-keyval'
import { useSyncExternalStore } from 'react'
import { apply, initial, gameReward, type Reward, type Partner, type Move } from './model'
import { firstPlayer, projected, reconcile, type Reply, type Save } from './sync'

type Status = 'loading' | 'local' | 'saved' | 'error'
const scope = import.meta.env.VITE_SUPABASE_URL ? ':' + import.meta.env.VITE_SUPABASE_URL : ''
const db = createStore('tomori-games' + scope, 'rooms')
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('tomori-room' + scope) : null
const listeners = new Set<() => void>()
const sessionKey = 'tomori-games.player' + scope
const prefix = 'player:'
let snapshot = { issue:'', name: '', room: initial, status: 'loading' as Status, reward: null as Reward | null, bonus: false, conflict: false }
let hideReward = 0
let hideIssue = 0
const syncing = new Set<string>()

function publish(change: Partial<typeof snapshot>) {
  snapshot = { ...snapshot, ...change }
  listeners.forEach(listener => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export const useRoom = () => useSyncExternalStore(subscribe, () => snapshot)
export const usePlayer = () => useSyncExternalStore(subscribe, () => snapshot.name)

async function refresh(name: string) {
  const save = await get<Save>(prefix + name, db)
  if (save && snapshot.name === name) {
    publish({ room: projected(save, navigator.onLine ? undefined : Date.now()), status: save.pending.length ? 'local' : 'saved' })
  }
  return save
}

export function move(command: Move) {
  return enqueue([command])
}

export function picnic(guests: Resident[], plates: Plates) {
  const { meals } = picnicTable(snapshot.room.bag,guests,plates)
  return meals.length ? enqueue(meals) : Promise.resolve(false)
}

export function buyMany(command: Extract<Move,{action:'buy'}>, count: number) {
  if (!Number.isSafeInteger(count) || count < 1 || count > 99) return Promise.resolve(false)
  return enqueue(Array.from({length:count}, () => command))
}

// Validate the whole basket before queuing the existing per-item sync operations.
async function enqueue(commands: Move[]) {
  const name = snapshot.name
  if (!name) return false
  let accepted = false
  try {
    await update<Save>(prefix + name, save => {
      if (!save) throw new Error('Missing room')
      let room = projected(save)
      for (const command of commands) {
        const next = apply(room,command)
        if (next === room) return save
        room = next
      }
      accepted = true
      return { ...save, pending: [...save.pending, ...commands] }
    }, db)
    await refresh(name)
    channel?.postMessage(name)
    void sync(name)
    return accepted
  } catch {
    if (snapshot.name === name) publish({ status: 'error' })
    return false
  }
}

export function life(change: Change) {
  return move({ action: 'life', item: change.op, change })
}

export function notice(issue: string) {
  publish({ issue })
  clearTimeout(hideIssue)
  hideIssue = window.setTimeout(() => publish({ issue:'' }), 2800)
}

export async function bake(batch: Batch) {
  const id = newKey()
  const item = bakedItem(batch,!!snapshot.room.life?.economy?.equipment.machine)
  if (!item || !await life({ op:'produce', work:{ ...batch, id, at:Date.now() } })) {
    notice('もちものを たしかめてね')
    return
  }
  const recorded = snapshot.room.life?.works?.some(work => work.id === id)
  notice(items[item].name + ' を もちものへ！' + (recorded ? '' : ' おもいでは いっぱい'))
  return true
}

export async function remember(creation: Creation) {
  const work = { ...creation, id:newKey(), at:Date.now() }
  const ok = await life({ op:'save', work })
  if (!ok && snapshot.status !== 'error') {
    const issue = JSON.stringify(work).length > 48000 ? 'えが おおきすぎるよ' : 'おもいでが いっぱい！'
    notice(issue)
  }
  return ok
}

export async function reward(game: Exclude<Reward, 'delivery'>, partner?: Partner) {
  // Roll once before enqueueing. Offline projection and retries reuse this decision.
  const earned = gameReward(game,partner,Math.random())
  const name = snapshot.name
  if (await move(earned) && snapshot.name === name) {
    window.clearTimeout(hideReward)
    publish({ reward: game, bonus: earned.bonus })
    hideReward = window.setTimeout(() => publish({ reward: null }), 1900)
  }
}

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://iiitsyipxyfqigegparo.supabase.co'
const endpoint = supabaseUrl + '/rest/v1/rpc/tomori_sync'
export const publishableKey = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_Tv8hv6s50h27rCpM1uuHYA_33T1Ih3W'

export function encodeTarget(command?: Move) {
  if (!command) return
  if(command.action==='ship' && command.buyer && command.mode) return [command.target,command.workId??'',command.buyer,command.mode].join(':')
  if (command.action === 'ship' && command.workId) return command.target + ':' + command.workId
  if (command.action === 'life') return JSON.stringify(command.change)
  if (command.action === 'place' && command.area) return command.area + ':' + command.target
  if (command.action === 'earn' && command.bonus === false) return command.target + ':' + (command.partner ?? '') + ':coins'
  if (command.action === 'earn' && command.partner) return command.target + ':' + command.partner
  return command.target
}

async function send(name: string, save: Save, command?: Move): Promise<Reply> {
  const response = await fetch(endpoint, {
    method: 'POST', headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      p_name: name, p_device: save.device,
      p_seq: command ? save.ack + 1 : 0,
      p_action: command?.action ?? 'read', p_item: command?.item,
      p_target: encodeTarget(command)
    }),
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw new Error('Room sync failed')
  return response.json()
}

async function receive(name: string, device: string, reply: Reply) {
  let conflict = false
  await update<Save>(prefix + name, current => {
    if (!current || current.device !== device) throw new Error('Room changed')
    conflict = reply.ack > current.ack && !reply.accepted
    return reconcile(current, reply)
  }, db)
  if (conflict && name === snapshot.name) {
    publish({ conflict: true })
    window.setTimeout(() => publish({ conflict: false }), 4000)
  }
  channel?.postMessage(name)
  return refresh(name)
}

async function sync(name: string, pendingOnly = false) {
  if (!name || syncing.has(name) || !navigator.onLine) return
  syncing.add(name)
  try {
    let save = await get<Save>(prefix + name, db)
    while (save && (!pendingOnly || save.pending.length)) {
      const reply = await send(name, save, save.pending[0])
      if (save.pending.length && reply.ack <= save.ack) throw new Error('Move not acknowledged')
      save = await receive(name, save.device, reply)
      pendingOnly = true
    }
  } catch {
    if (name === snapshot.name) publish({ status: 'local' })
  } finally {
    syncing.delete(name)
  }
}

// Tablets opening Vite over the LAN may lack the secure-context randomUUID API.
export function newKey() {
  if (crypto.randomUUID) return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}

export function rememberedPlayer() {
  return sessionStorage.getItem(sessionKey) ?? ''
}

export async function login(name: string) {
  const id = prefix + name
  const cached = await get<Save>(id, db)
  // Before named profiles the only player was ともり. Import unsent moves once.
  const old = !cached && name === firstPlayer ? await get<{ pending: Move[] }>('home', db) : undefined
  if (!cached) {
    await update<Save>(id, current => current ?? {
      device: newKey(), ack: 0, synced: { ...initial, care_at: new Date().toISOString() }, pending: old?.pending ?? [],
    }, db)
  }
  const save = await get<Save>(id, db)
  if (!save) throw new Error('Missing room')
  let connected = false
  if (navigator.onLine) {
    try {
      const reply = await send(name, save)
      await receive(name, save.device, reply)
      connected = true
    } catch {
      // The local queue can still accept moves during a network outage.
    }
  }
  const latest = await get<Save>(id, db)
  if (!latest) throw new Error('Missing room')
  sessionStorage.setItem(sessionKey, name)
  publish({
    name, room: projected(latest, connected ? undefined : Date.now()), reward: null, conflict: false,
    status: connected && !latest.pending.length ? 'saved' : 'local',
  })
  if (connected) void flushPending()
}

export function switchPlayer() {
  sessionStorage.removeItem(sessionKey)
  // The minigames retain in-progress rounds in module scope.
  location.replace('#/login')
  location.reload()
}

export function syncRoom() {
  return sync(snapshot.name)
}

async function flushPending() {
  const names = await keys<string>(db)
  for (const id of names) {
    if (id.startsWith(prefix)) void sync(id.slice(prefix.length), true)
  }
}

channel?.addEventListener('message', event => {
  if (event.data === snapshot.name) void refresh(snapshot.name)
})
window.addEventListener('online', () => {
  void syncRoom()
  void flushPending()
})
window.addEventListener('focus', () => void syncRoom())
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) void syncRoom()
})
window.setInterval(() => {
  if (document.hidden || !snapshot.name) return
  if (!navigator.onLine && ['#/room','#/economy','#/market'].includes(location.hash)) {
    void refresh(snapshot.name)
    return
  }
  if (['', '#/', '#/town', '#/room', '#/market', '#/pudding', '#/economy'].includes(location.hash) || location.hash.startsWith('#/visit/') || snapshot.status === 'local') void syncRoom()
}, 15000)
