/**
 * Turns the schemas into one TypeScript file. Shared by the generate script and the drift test.
 * The schemas stay the source of truth; this only reshapes them for json-schema-to-typescript.
 */
import { compile, type JSONSchema } from 'json-schema-to-typescript'
import { COMMON_SCHEMA, RECORD_NAMES, RECORD_SCHEMAS } from '../src/schemas.ts'

type Node = Record<string, unknown>
const isNode = (v: unknown): v is Node => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Rewrite every schema for a single combined document: refs to local $defs, no ids. */
function reshape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reshape)
  if (!isNode(value)) return value
  // A $ref with a description beside it would become a duplicate type (Mood1, Point1...).
  if (typeof value.$ref === 'string') return { $ref: value.$ref.replace(/^common\.schema\.json#/, '#') }
  const out: Node = {}
  for (const [key, child] of Object.entries(value)) {
    if (key === '$id' || key === '$schema') continue
    out[key] = reshape(child)
  }
  // Conditional requirements (if/then) cannot be typed; the validator enforces them.
  if (Array.isArray(out.allOf) && out.allOf.every((s) => isNode(s) && 'if' in s)) delete out.allOf
  // A map keyed by a fixed set of names becomes optional properties, so the keys are typed.
  const names = isNode(out.propertyNames) ? out.propertyNames.enum : undefined
  if (Array.isArray(names) && isNode(out.additionalProperties)) {
    out.properties = Object.fromEntries(names.map((n) => [String(n), out.additionalProperties]))
    out.additionalProperties = false
    delete out.propertyNames
  }
  return out
}

export async function generateTypes(): Promise<string> {
  const defs: Node = { ...(reshape(COMMON_SCHEMA.$defs) as Node) }
  for (const name of RECORD_NAMES) {
    const schema = RECORD_SCHEMAS[name]
    defs[schema.title] = reshape(schema)
  }
  const combined = { title: 'TraceContracts', type: 'object', additionalProperties: false, $defs: defs }
  const source = await compile(combined as JSONSchema, 'TraceContracts', {
    bannerComment:
      '/* Generated from contracts/schemas by `npm run generate`. Do not edit: change the schema, then regenerate. */',
    unreachableDefinitions: true,
    additionalProperties: false,
    strictIndexSignatures: true,
    maxItems: -1, // plain arrays, not tuple unions; the validator enforces the limit
    format: true,
    style: { semi: false, singleQuote: true, printWidth: 100 },
  })
  // The empty wrapper type is only a vehicle for the definitions.
  return source
    .replace(/export interface TraceContracts \{\}\n\n?/, '')
    .replace(/\n \*\n \* This interface was referenced by[^\n]*\n \* via the `definition` "[^"]+"\./g, '')
    .replace(/\/\*\*\n \* This interface was referenced by[^\n]*\n \* via the `definition` "[^"]+"\.\n \*\/\n/g, '')
}
