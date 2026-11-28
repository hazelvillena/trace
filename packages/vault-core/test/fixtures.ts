import { readdirSync, readFileSync } from 'node:fs'
import type { Thought } from '@trace/contracts'

const dir = new URL('../../../contracts/examples/valid/', import.meta.url)

/** The contract's valid thought examples, so vault tests follow the contracts. */
export const exampleThoughts: { name: string; thought: Thought }[] = readdirSync(dir)
  .filter((f) => f.startsWith('thought.'))
  .map((f) => ({ name: f, thought: JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as Thought }))

export function example(name: string): Thought {
  const found = exampleThoughts.find((e) => e.name === `thought.${name}.json`)
  if (!found) throw new Error(`No example thought.${name}.json`)
  return structuredClone(found.thought)
}

export const audioBytes = new Uint8Array([79, 103, 103, 83, 0, 1, 2, 3])
