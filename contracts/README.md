# Contracts

Every record that crosses a boundary (pet, inbox, vault, MCP) is defined here once. The schemas are the source of truth (ADR 0003); [docs/DATA.md](../docs/DATA.md) explains them.

```
schemas/            JSON Schema (2020-12), one file per record + common.schema.json
examples/valid/     <record>.<case>.json, must pass
examples/invalid/   <record>.<case>.json, must fail (one reason each)
src/generated/      TypeScript types, generated, never edited
src/                registry, validate() and parse()
scripts/            the type generator
```

## Use

```ts
import { parse, validate, type Thought } from '@trace/contracts'

const thought = parse('thought', json)       // throws, listing every problem
const result = validate('capture', json)     // { ok: true, value } | { ok: false, errors }
```

## Change a format

1. Edit the schema in `schemas/` (or add one and register it in `src/schemas.ts` and `RecordTypes`).
2. Add or update a valid and an invalid example.
3. `npm run generate`, then `npm test`.

Breaking change? Bump that record's `schemaVersion` const and add a migration where it is read.

Firmware C structs are generated from the same schemas when the firmware starts (Stage B).
