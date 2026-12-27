export const symptoms = ['おなかが いたい', 'くしゃみが でる', 'ころんで すりむいた', 'おねつが ある', 'とげが ささった'] as const

export type Appointment = { index: number, symptom: number }

export function round(count: number, previous?: Appointment, random = Math.random): Appointment[] {
  function shuffle(size: number, last?: number) {
    const order = Array.from({length:size}, (_,i) => i)
    for (let i = size - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    // Avoid repeats at the boundary between two rounds.
    if (size > 1 && order[0] === last) {
      const j = 1 + Math.floor(random() * (size - 1))
      ;[order[0], order[j]] = [order[j], order[0]]
    }
    return order
  }
  const complaints = shuffle(symptoms.length, previous?.symptom)
  return shuffle(count, previous?.index).map((index,i) => ({ index, symptom: complaints[i % complaints.length] }))
}
