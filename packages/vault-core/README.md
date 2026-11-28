# vault-core

The vault without any UI: thoughts as Markdown files with their audio next to them, checked against `@trace/contracts` on every read and write. Used by the app, the MCP server and the inbox.

```
src/
  vault.ts          Vault: open, save, get, audio, list, remove, rebuild
  markdown.ts       a thought <-> a Markdown file (front matter + transcript body)
  paths.ts          YYYY/MM/DD/<id>.md, dated by the local day
  raw.ts            which fields may never change (ADR 0002)
  thought-index.ts  the index interface + in-memory version (rebuildable, ADR 0001)
  storage/          the Storage interface; memory and disk backends
  time.ts, ids.ts   time of day, local dates, ULIDs
```

## Use

```ts
import { Vault, newId, timeOfDay } from '@trace/vault-core'
import { NodeStorage } from '@trace/vault-core/node'

const { vault, report } = await Vault.open(new NodeStorage('~/TraceVault'))
await vault.save(thought, audioBytes)   // validates, writes audio then Markdown
const latest = vault.list({ limit: 10 }) // newest first
```

## Rules it enforces

- Every thought is validated against the contract when saved and when read.
- Raw fields (`id`, `createdAt`, `timezone`, `source`, `audio`, and typed text) never change.
- A thought with audio needs its audio file the first time it is saved.
- Unreadable files are reported by `rebuild()` and left untouched, never deleted.
- Storage never writes outside the vault folder.

Storage backends are swappable (`Storage`): disk now, phone and browser later. The index gets a SQLite version with search in Stage C.
