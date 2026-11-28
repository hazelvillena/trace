import { Ajv2020, type ErrorObject, type ValidateFunction } from 'ajv/dist/2020.js'
import addFormatsModule from 'ajv-formats'
import { COMMON_SCHEMA, RECORD_NAMES, RECORD_SCHEMAS, type RecordName } from './schemas.ts'
import type { Capture, CaptureAck, Digest, Encounter, Place, Theme, Thought } from './generated/types.ts'

/** The TypeScript type for each record name. */
export type RecordTypes = {
  capture: Capture
  'capture-ack': CaptureAck
  thought: Thought
  theme: Theme
  place: Place
  encounter: Encounter
  digest: Digest
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: string[] }

// ajv-formats ships CommonJS; its default export arrives nested under some bundlers.
const addFormats = ((addFormatsModule as unknown as { default?: unknown }).default ??
  addFormatsModule) as unknown as (ajv: Ajv2020) => Ajv2020

// strictRequired is off: if/then may require properties declared on the parent schema.
const ajv = new Ajv2020({ allErrors: true, strict: true, strictTypes: false, strictRequired: false })
addFormats(ajv)
ajv.addSchema(COMMON_SCHEMA)
for (const name of RECORD_NAMES) ajv.addSchema(RECORD_SCHEMAS[name])

const compiled = new Map<RecordName, ValidateFunction>()
function validatorFor(name: RecordName): ValidateFunction {
  let fn = compiled.get(name)
  if (!fn) {
    fn = ajv.getSchema(RECORD_SCHEMAS[name].$id)
    if (!fn) throw new Error(`No schema registered for ${name}`)
    compiled.set(name, fn)
  }
  return fn
}

function describe(errors: ErrorObject[] | null | undefined): string[] {
  return (errors ?? []).map((e) => {
    const extra = 'additionalProperty' in e.params ? ` (${String(e.params.additionalProperty)})` : ''
    return `${e.instancePath || '/'} ${e.message ?? 'is invalid'}${extra}`
  })
}

/** Check data against a record's schema. Never throws for bad data. */
export function validate<N extends RecordName>(name: N, data: unknown): ValidationResult<RecordTypes[N]> {
  const fn = validatorFor(name)
  return fn(data) ? { ok: true, value: data as RecordTypes[N] } : { ok: false, errors: describe(fn.errors) }
}

/** Like validate, but throws with every problem listed. Use at trust boundaries. */
export function parse<N extends RecordName>(name: N, data: unknown): RecordTypes[N] {
  const result = validate(name, data)
  if (!result.ok) throw new Error(`Invalid ${name}:\n  ${result.errors.join('\n  ')}`)
  return result.value
}
