import type { Thought } from '@trace/contracts'

/**
 * Fields written once and never changed (ADR 0002). A transcript is raw only when there is no
 * audio: typed or agent text. A transcript made from audio is derived and may be redone.
 */
export function rawChanges(before: Thought, after: Thought): string[] {
  const fields = ['id', 'createdAt', 'timezone', 'source', 'audio'] as const
  const changed: string[] = fields.filter((f) => !same(before[f], after[f]))
  if (!before.audio && !same(before.transcript, after.transcript)) changed.push('transcript')
  return changed
}

/** Deep equality for JSON values, ignoring key order. No Node imports, so it runs anywhere. */
function same(a: unknown, b: unknown): boolean {
  return canonical(a) === canonical(b)
}

function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => (x < y ? -1 : 1)))
      : v,
  )
}
