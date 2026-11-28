import type { Slug, Thought, ThoughtKind, ThoughtStatus, Ulid } from '@trace/contracts'

/** What the index keeps per thought: enough to list, filter and find the file. */
export type IndexEntry = {
  id: Ulid
  path: string
  createdAt: string
  status: ThoughtStatus
  kind?: ThoughtKind
  title?: string
  topics: Slug[]
  themeIds: Ulid[]
}

/**
 * A cache over the vault files, always rebuildable from them (ADR 0001).
 * The in-memory version is enough for now; search and embeddings get a SQLite version in Stage C.
 */
export interface ThoughtIndex {
  clear(): void
  upsert(entry: IndexEntry): void
  remove(id: Ulid): void
  get(id: Ulid): IndexEntry | undefined
  /** Newest first. */
  all(): IndexEntry[]
}

export function toEntry(thought: Thought, path: string): IndexEntry {
  return {
    id: thought.id,
    path,
    createdAt: thought.createdAt,
    status: thought.status,
    ...(thought.kind && { kind: thought.kind }),
    ...(thought.title && { title: thought.title }),
    topics: thought.topics ?? [],
    themeIds: thought.themeIds ?? [],
  }
}

export class MemoryIndex implements ThoughtIndex {
  private readonly entries = new Map<Ulid, IndexEntry>()

  clear() {
    this.entries.clear()
  }
  upsert(entry: IndexEntry) {
    this.entries.set(entry.id, entry)
  }
  remove(id: Ulid) {
    this.entries.delete(id)
  }
  get(id: Ulid) {
    return this.entries.get(id)
  }
  all() {
    // ULIDs sort by time, so sorting by id gives creation order without parsing dates.
    return [...this.entries.values()].sort((a, b) => (a.id < b.id ? 1 : a.id > b.id ? -1 : 0))
  }
}
