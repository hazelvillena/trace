import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { generateTypes } from '../scripts/typegen.ts'
import { RECORD_NAMES, RECORD_SCHEMAS } from '../src/index.ts'

const schemasDir = new URL('../schemas/', import.meta.url)

describe('schemas', () => {
  it('are all registered', () => {
    const files = readdirSync(schemasDir).filter((f) => f.endsWith('.schema.json'))
    const stems = files.map((f) => f.replace('.schema.json', '')).filter((s) => s !== 'common')
    expect(stems.sort()).toEqual([...RECORD_NAMES].sort())
  })

  it.each(RECORD_NAMES)('%s has an $id matching its file and a version', (name) => {
    const schema = RECORD_SCHEMAS[name]
    expect(schema.$id.endsWith(`/${name}.schema.json`)).toBe(true)
    expect(schema.properties.schemaVersion).toEqual({ const: 1 })
  })
})

describe('generated types', () => {
  it('match the schemas (run `npm run generate` if this fails)', async () => {
    const onDisk = readFileSync(new URL('../src/generated/types.ts', import.meta.url), 'utf8')
    expect(onDisk).toBe(await generateTypes())
  })
})
