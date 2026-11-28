# Trace

A Charmer that catches your thoughts, and a vault where you see them connect.

- **The pet** (ESP32-S3, round AMOLED): tap, talk, and the thought lands in your vault. It is also the playful side of Charmers: the world you build as you go, and the friends you meet.
- **The vault**: your thoughts as a living map, beautiful and easy to explore on desktop and phone. Yours, in plain files.
- **Agents**: Claude, Codex and any MCP client can read and add to the vault.

> Status: MVP in progress. See [docs/PLAN.md](docs/PLAN.md).

## Repo map

```
contracts/        data formats between parts (the source of truth)
packages/
  vault-core/     vault files, index, links, themes, layout
  brain/          transcribe, summarise, categorise (swappable providers)
apps/
  vault/          the vault platform (web: desktop + phone)
  mcp/            MCP server for agents
services/inbox/   receives captures from the pet, holds them until the app collects them
firmware/         the pet on the ESP32-S3
design/
  platform/       the vault's look (paper)
  pet/            the pet's look (black screen)
docs/             context, plan, data model, decisions
```

Folders appear as each stage starts.

## Docs

- [CONTEXT](docs/CONTEXT.md): what Trace is and why. Read first.
- [PLAN](docs/PLAN.md): MVP stages and status.
- [DATA](docs/DATA.md): the data model.
- [Decisions](docs/adr/README.md): one short record per decision.

## Conventions

- Contracts change first, code second. Never redefine a format inside a part.
- Files in the vault are the truth; every index is rebuildable.
- Secrets stay in `.env` files (never committed). Hardware backups stay in `backups/` (never committed).
