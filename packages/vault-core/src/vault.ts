import { parse, validate, type Thought, type Ulid } from '@trace/contracts'
import { fromMarkdown, toMarkdown } from './markdown.ts'
import { audioPath, isThoughtFile, thoughtPath } from './paths.ts'
import { rawChanges } from './raw.ts'
import type { Storage } from './storage/storage.ts'
import { MemoryIndex, toEntry, type IndexEntry, type ThoughtIndex } from './thought-index.ts'

export type RebuildReport = {
  indexed: number
  /** Files that could not be read as thoughts. They are left untouched. */
  problems: { path: string; errors: string[] }[]
}

const encoder = new TextEncoder()
const decoder = new TextDecoder()

/**
 * The vault: thoughts as Markdown files with their audio next to them (ADR 0001), checked
 * against the contracts on every read and write.
 */
export class Vault {
  private constructor(
    private readonly storage: Storage,
    private readonly index: ThoughtIndex,
  ) {}

  /** Opens a vault and builds its index from the files. */
  static async open(storage: Storage, index: ThoughtIndex = new MemoryIndex()): Promise<{ vault: Vault; report: RebuildReport }> {
    const vault = new Vault(storage, index)
    return { vault, report: await vault.rebuild() }
  }

  /** Throws the index away and reads every thought file again. */
  async rebuild(): Promise<RebuildReport> {
    this.index.clear()
    const report: RebuildReport = { indexed: 0, problems: [] }
    for (const path of (await this.storage.list()).filter(isThoughtFile)) {
      const result = await this.readFile(path)
      if (!result.ok) {
        report.problems.push({ path, errors: result.errors })
        continue
      }
      if (thoughtPath(result.value) !== path) {
        report.problems.push({ path, errors: [`belongs at ${thoughtPath(result.value)}`] })
        continue
      }
      this.index.upsert(toEntry(result.value, path))
      report.indexed++
    }
    return report
  }

  /**
   * Saves a new thought or an update to one. Audio bytes are required the first time a thought
   * with audio is saved. Raw fields of an existing thought can never change (ADR 0002).
   */
  async save(input: unknown, audio?: Uint8Array): Promise<Thought> {
    const thought = parse('thought', input)
    const path = thoughtPath(thought)
    const existing = await this.get(thought.id)
    if (existing) {
      const changed = rawChanges(existing, thought)
      if (changed.length) throw new Error(`Raw fields cannot change: ${changed.join(', ')}`)
    }

    const audioFile = audioPath(thought)
    if (audio && !audioFile) throw new Error('Audio given for a thought without an audio field')
    if (audioFile && audio) await this.storage.write(audioFile, audio)
    else if (audioFile && !(await this.storage.exists(audioFile))) throw new Error(`Missing audio: ${audioFile}`)

    await this.storage.write(path, encoder.encode(toMarkdown(thought)))
    this.index.upsert(toEntry(thought, path))
    return thought
  }

  async get(id: Ulid): Promise<Thought | undefined> {
    const entry = this.index.get(id)
    if (!entry) return undefined
    const result = await this.readFile(entry.path)
    if (!result.ok) throw new Error(`Invalid thought at ${entry.path}:\n  ${result.errors.join('\n  ')}`)
    return result.value
  }

  async audio(id: Ulid): Promise<Uint8Array | undefined> {
    const thought = await this.get(id)
    const file = thought && audioPath(thought)
    return file ? this.storage.read(file) : undefined
  }

  /** Newest first. */
  list(options: { limit?: number } = {}): IndexEntry[] {
    const all = this.index.all()
    return options.limit === undefined ? all : all.slice(0, options.limit)
  }

  /** Deletes a thought and its audio. */
  async remove(id: Ulid): Promise<void> {
    const thought = await this.get(id)
    if (!thought) return
    const file = audioPath(thought)
    if (file) await this.storage.remove(file)
    await this.storage.remove(thoughtPath(thought))
    this.index.remove(id)
  }

  private async readFile(path: string) {
    const bytes = await this.storage.read(path)
    if (!bytes) return { ok: false as const, errors: ['file is missing'] }
    try {
      return validate('thought', fromMarkdown(decoder.decode(bytes)))
    } catch (error) {
      return { ok: false as const, errors: [(error as Error).message] }
    }
  }
}
