import type { Work } from './life'

let project: Work | undefined
export function reopen(work: Work) {
  project = work
  location.hash = work.kind === 'flan' ? '#/pudding' : work.kind === 'drawing' ? '#/kindergarten' : '#/factory'
}
export function takeProject<K extends Work['kind']>(kind: K) {
  if (project?.kind !== kind) return
  const work = project
  project = undefined
  return work as Extract<Work, { kind: K }>
}
