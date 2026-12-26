import { animals, badges, menus, type Animal, type Badge, type Food } from './rules.ts'

type Customer = { animal: Animal, badge: Badge }
export type Service = {
  round: number
  guests: Customer[]
  animal: Animal
  badge: Badge
  menu: readonly Food[]
  turn: number
  second: boolean
  served?: Food
}

// Each group exercises every exit. In the two-test version the last two
// customers differ only by their badges, so the animal alone cannot decide.
export function service(round = 0): Service {
  const offset = Math.floor(round / 3)
  const animal = animals[offset % 3]
  const other = animals[(offset + 1) % 3]
  const badge = badges[offset % 3]
  const different = badges[(offset + 1) % 3]
  const guests: Customer[] = [
    { animal, badge: different },
    { animal: round % 3 === 1 ? animal : other, badge },
    { animal: round % 3 === 2 ? other : round % 3 === 0 ? animals[(offset + 2) % 3] : animal, badge: badges[(offset + 2) % 3] },
  ]
  if (round > 0) {
    for (let i = guests.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[guests[i], guests[j]] = [guests[j], guests[i]]
    }
  }
  return { round, guests, animal, badge, menu: menus[round % menus.length], turn: 0, second: false }
}

export function decision(game: Service) {
  const guest = game.guests[game.turn]
  const byBadge = game.round % 3 === 1 || game.second
  const askAgain = game.round % 3 === 2 && !game.second
  return {
    guest, byBadge,
    test: byBadge ? game.badge : game.animal,
    actual: byBadge ? guest.badge : guest.animal,
    yes: game.menu[game.second ? 1 : 0],
    no: askAgain ? undefined : game.menu[game.second ? 2 : 1],
  }
}

export function answer(game: Service, yes: boolean): Service {
  const rule = decision(game)
  if (game.served || yes !== (rule.actual === rule.test)) return game
  const food = yes ? rule.yes : rule.no
  return food ? { ...game, served: food } : { ...game, second: true }
}

export function nextGuest(game: Service): Service {
  if (!game.served) return game
  return game.turn + 1 === game.guests.length ? service(game.round + 1)
    : { ...game, turn: game.turn + 1, second: false, served: undefined }
}
