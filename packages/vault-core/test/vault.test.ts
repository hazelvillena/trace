import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryStorage, newId, thoughtPath, Vault, type Storage } from '../src/index.ts'
import { NodeStorage } from '../src/storage/node.ts'
import { audioBytes, example, exampleThoughts } from './fixtures.ts'

const temps: string[] = []
afterEach(async () => {
  await Promise.all(temps.splice(0).map((dir) => rm(dir, { recursive: true, force: true })))
})

const backends: [string, () => Promise<Storage>][] = [
  ['memory', async () => new MemoryStorage()],
  [
    'disk',
    async () => {
      const dir = await mkdtemp(join(tmpdir(), 'trace-vault-'))
      temps.push(dir)
      return new NodeStorage(dir)
    },
  ],
]

/** Saves every example thought, with audio where the thought has some. */
async function seeded(storage: Storage) {
  const { vault } = await Vault.open(storage)
  for (const { thought } of exampleThoughts) await vault.save(thought, thought.audio ? audioBytes : undefined)
  return vault
}

describe.each(backends)('vault on %s', (_name, make) => {
  it('reads back every thought unchanged', async () => {
    const vault = await seeded(await make())
    for (const { thought } of exampleThoughts) expect(await vault.get(thought.id)).toEqual(thought)
  })

  it('keeps audio next to its thought', async () => {
    const storage = await make()
    const vault = await seeded(storage)
    const thought = example('device-ready')
    expect(await vault.audio(thought.id)).toEqual(audioBytes)
    expect(await storage.list()).toContain(thoughtPath(thought).replace(/[^/]+$/, thought.audio!.path))
  })

  it('rebuilds the same index from the files alone', async () => {
    const storage = await make()
    const before = (await seeded(storage)).list()
    const { vault, report } = await Vault.open(storage)
    expect(report).toEqual({ indexed: exampleThoughts.length, problems: [] })
    expect(vault.list()).toEqual(before)
  })

  it('lists newest first', async () => {
    const vault = await seeded(await make())
    const ids = vault.list().map((e) => e.id)
    expect(ids).toEqual([...ids].sort().reverse())
    expect(vault.list({ limit: 1 })).toHaveLength(1)
  })

  it('removes a thought and its audio', async () => {
    const storage = await make()
    const vault = await seeded(storage)
    const thought = example('device-ready')
    await vault.remove(thought.id)
    expect(await vault.get(thought.id)).toBeUndefined()
    expect((await storage.list()).some((p) => p.includes(thought.id))).toBe(false)
  })
})

describe('vault rules', () => {
  it('refuses a thought that breaks the contract', async () => {
    const { vault } = await Vault.open(new MemoryStorage())
    await expect(vault.save({ ...example('agent-note'), kind: 'rant' })).rejects.toThrow(/Invalid thought/)
  })

  it('needs the audio the first time a thought with audio is saved', async () => {
    const { vault } = await Vault.open(new MemoryStorage())
    await expect(vault.save(example('device-ready'))).rejects.toThrow(/Missing audio/)
  })

  it('refuses audio for a thought without an audio field', async () => {
    const { vault } = await Vault.open(new MemoryStorage())
    await expect(vault.save(example('agent-note'), audioBytes)).rejects.toThrow(/without an audio field/)
  })

  it('lets derived fields change but never raw ones', async () => {
    const vault = await seeded(new MemoryStorage())
    const thought = example('device-ready')
    await expect(vault.save({ ...thought, summary: 'A better summary.' })).resolves.toMatchObject({ summary: 'A better summary.' })
    await expect(vault.save({ ...thought, createdAt: '2026-11-27T15:00:00Z' })).rejects.toThrow(/createdAt/)
    const note = example('agent-note')
    await expect(vault.save({ ...note, transcript: { text: 'Rewritten.', language: 'en' } })).rejects.toThrow(/transcript/)
  })

  it('takes a captured thought through to ready', async () => {
    const vault = await seeded(new MemoryStorage())
    const captured = example('captured')
    const ready = {
      ...captured,
      status: 'ready',
      transcript: { text: 'Remember to back up the board.', language: 'en' },
      title: 'Back up the board',
      summary: 'A reminder to back up the board.',
      kind: 'todo',
      mood: { valence: 0, energy: 0.3, label: 'calm' },
    }
    await vault.save(ready)
    expect(await vault.get(captured.id)).toEqual(ready)
  })

  it('reports unreadable files on rebuild and leaves them alone', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'trace-vault-'))
    temps.push(dir)
    const storage = new NodeStorage(dir)
    await seeded(storage)
    const brokenId = newId()
    await storage.write(`2026/11/27/${brokenId}.md`, new TextEncoder().encode('not a thought'))
    const { vault, report } = await Vault.open(storage)
    expect(report.indexed).toBe(exampleThoughts.length)
    expect(report.problems).toEqual([{ path: `2026/11/27/${brokenId}.md`, errors: ['Missing front matter'] }])
    expect(await vault.get(brokenId)).toBeUndefined()
  })

  it('never writes outside the vault folder', async () => {
    const storage = new NodeStorage(await mkdtemp(join(tmpdir(), 'trace-vault-')))
    temps.push(storage.root)
    await expect(storage.write('../escape.md', new Uint8Array())).rejects.toThrow(/leaves the vault/)
  })

  it('makes ids that sort in creation order', () => {
    const at = new Date('2026-11-27T12:00:00Z')
    const ids = [newId(at), newId(at), newId(at)]
    expect([...ids].sort()).toEqual(ids)
  })
})
