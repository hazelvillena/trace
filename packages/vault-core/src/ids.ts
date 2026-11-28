import { monotonicFactory } from 'ulid'

const next = monotonicFactory()

/** A new ULID. Ids made in the same millisecond still sort in creation order. */
export function newId(at: Date = new Date()): string {
  return next(at.getTime())
}
