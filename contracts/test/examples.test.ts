import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parse, RECORD_NAMES, validate, type RecordName } from '../src/index.ts'

const dir = (kind: 'valid' | 'invalid') => new URL(`../examples/${kind}/`, import.meta.url)

/** Examples are named <record>.<case>.json, e.g. capture-ack.ready.json. */
function examples(kind: 'valid' | 'invalid') {
  return readdirSync(dir(kind))
    .filter((f) => f.endsWith('.json'))
    .map((file) => {
      const record = file.slice(0, file.indexOf('.')) as RecordName
      const data: unknown = JSON.parse(readFileSync(new URL(file, dir(kind)), 'utf8'))
      return { file, record, data }
    })
}

describe('examples', () => {
  const valid = examples('valid')
  const invalid = examples('invalid')

  it('name a known record', () => {
    for (const { file, record } of [...valid, ...invalid]) expect(RECORD_NAMES, file).toContain(record)
  })

  it('cover every record with at least one valid and one invalid case', () => {
    for (const name of RECORD_NAMES) {
      expect(valid.some((e) => e.record === name), `valid ${name}`).toBe(true)
      expect(invalid.some((e) => e.record === name), `invalid ${name}`).toBe(true)
    }
  })

  it.each(valid)('valid/$file passes', ({ record, data }) => {
    const result = validate(record, data)
    expect(result.ok ? [] : result.errors).toEqual([])
  })

  it.each(invalid)('invalid/$file fails', ({ record, data }) => {
    expect(validate(record, data).ok).toBe(false)
  })
})

describe('parse', () => {
  it('returns the typed record', () => {
    const [first] = examples('valid').filter((e) => e.record === 'thought')
    const thought = parse('thought', first?.data)
    expect(thought.schemaVersion).toBe(1)
  })

  it('throws listing every problem', () => {
    expect(() => parse('capture', { id: 'nope' })).toThrow(/Invalid capture/)
  })
})
