import { advanceCare, apply, type Room, type Move } from './model.ts'

export const firstPlayer = 'ともり'

export function playerName(input: string) {
  const name = input.normalize('NFKC').trim()
  if (Array.from(name).length > 20 || /\p{Cc}/u.test(name)) return ''
  return name
}

export type Save = {
  device: string
  ack: number
  synced: Room
  pending: Move[]
}
export type Reply = { room: Room, ack: number, accepted: boolean }

export function projected(save: Save, offlineTime?: number): Room {
  const room = offlineTime === undefined ? save.synced : advanceCare(save.synced, offlineTime)
  return save.pending.reduce(apply, room)
}

// Global room revisions include other tablets' moves. Only this device's
// acknowledgment can remove an entry from its local queue.
export function reconcile(save: Save, reply: Reply): Save {
  if (reply.ack < save.ack || reply.room.revision < save.synced.revision) return save
  return {
    device: save.device,
    ack: reply.ack,
    synced: reply.room,
    pending: save.pending.slice(reply.ack - save.ack),
  }
}
