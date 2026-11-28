# Trace

Rascal, a small pet that catches your thoughts, and a vault where you see them connect.

- **Rascal** (the pet, ESP32-S3, round AMOLED): tap, talk, and the thought lands in your vault. It is also the playful side: the world you build as you go, and your friends' Rascals you meet.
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
firmware/         Rascal on the ESP32-S3 (see firmware/README.md)
design/
  platform/       the vault's look (paper)
  pet/            Rascal's look: form data, renderer, browser preview (npm run pet)
docs/             context, plan, data model, decisions
```

Folders appear as each stage starts.

## Docs

- [CONTEXT](docs/CONTEXT.md): what Trace is and why. Read first.
- [PLAN](docs/PLAN.md): MVP stages and status.
- [DATA](docs/DATA.md): the data model.
- [HARDWARE](docs/HARDWARE.md): Rascal's board, chips and pins.
- [Decisions](docs/adr/README.md): one short record per decision.

## Develop

```bash
npm install
npm run verify      # typecheck + tests in every package
npm run generate    # regenerate types after changing a schema
```

## Voice to vault (laptop)

Runs fully on the laptop. Needs `ffmpeg`, `whisper-cpp` and `ollama` (Homebrew), the Whisper and Ollama models (see [services/inbox](services/inbox/README.md)), and a `.env` made from `.env.example`.

```bash
npm run inbox                 # terminal 1: the inbox
npm run trace -- record       # terminal 2: speak, press Enter
npm run trace -- collect      # move it into the vault
npm run trace -- list
```

## Conventions

- Contracts change first, code second. Never redefine a format inside a part.
- Files in the vault are the truth; every index is rebuildable.
- Secrets stay in `.env` files (never committed). Hardware backups stay in `backups/` (never committed).
