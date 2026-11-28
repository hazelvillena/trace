# Plan

The MVP in five stages. Each stage ends in something that works end to end. Tick boxes as they land; keep "Done when" honest.

The first goal is **voice to vault**: speak, and the thought appears in the vault, categorised and linked. Everything else builds on that path.

## Stage A · Foundation

- [x] Back up the board's factory flash and read the eFuses (read-only, into `backups/`)
- [x] `contracts/`: JSON Schemas for Capture, CaptureAck, Thought, Theme, Place, Encounter, Digest (Link, Mood and others in `common`), with valid and invalid examples
- [x] Generate TypeScript types from the schemas (C structs for the firmware come with Stage B)
- [x] Validation tests: valid examples pass, invalid ones fail, generated types never drift
- [x] `packages/vault-core`: write and read thoughts as Markdown + audio, rebuildable in-memory index, raw fields protected

**Done when:** a thought written by `vault-core` validates against the schema and reads back unchanged.

## Stage B · Voice to vault

- [x] `packages/brain`: `Transcriber` and `Understander` interfaces; whisper.cpp, Ollama (default), Claude and offline stand-ins (ADR 0012, 0013). Embeddings come with Stage C
- [x] `services/inbox`: receive a Capture, run brain, return a CaptureAck, hold the Thought until collected
- [x] Laptop mic first: `trace record` / `trace send`, then `trace collect` puts the thought in the vault
- [x] First run on spoken notes, fully local: Whisper + Ollama, about 10 seconds per note
- [x] Inbox answers `received` at once and files in the background; Rascal asks for the ack until `ready` (ADR 0015)
- [ ] Laptop inbox and Ollama start automatically at login
- [x] Firmware: ESP-IDF 6.1 on Waveshare's board package; display, touch, mic, Wi-Fi, network time
- [ ] Generate C types from `contracts/` (the Capture JSON is hand-written for now)
- [x] Hold to talk: press 1 second, talk while holding, let go to send
- [x] Store and retry: captures wait in flash until the inbox has them
- [x] Board capture end to end; a minimal Rascal shows listening, got it, then the mood (first real thought: 2026-11-28)

**Done when:** you hold Rascal, say a sentence, let go: it says "got it" at once, reacts within seconds, and the thought is in the vault.

## Stage C · The vault platform + MCP

- [ ] `design/platform`: tokens, palette, textures (halftone, grain), type, motion
- [ ] Linking and themes in `vault-core`, stable layout (positions persist)
- [ ] SQLite index in `.trace/` with full-text search and embeddings
- [ ] `apps/vault`: the map with three zoom levels (colonies and themes, threads, the thought itself)
- [ ] Thought view: audio, transcript, summary, relatives light up on the map
- [ ] Search that lights up the map; works on desktop and phone
- [ ] `apps/mcp`: `search`, `get`, `recent`, `themes`, `related`, `places`, `add_thought`; tested with Claude and Codex

**Done when:** you can explore a real vault of your own voice notes on desktop and phone, and ask Claude about it.

## Stage D · The pet

- [ ] `design/pet`: forms drawn from the C1–C5 outlines, moods, motion rules, all as data
- [x] Soft gradient look: one renderer for the browser and the board (design/pet), pre-rendered breathing frames
- [x] Browser preview (`npm run pet`): outlined eyes with expressions, roaming with wall squash, states and moods
- [x] Port the soft body, eyes, expressions and deliberate motion to the board (images in their own flash partition)
- [ ] Procedural traits: palette (and later form) generated per Rascal
- [ ] Browser prototype on a black 466×466 circle: breathing, gaze, blinking, mood, time of day, simulated tilt and shake
- [ ] Lock the look in the browser, then port it to the board
- [ ] Motion: tilt flows, shake scatters, pick up wakes, face down sleeps (mic off)
- [ ] Recall: double-tap shows your recent thoughts on the screen
- [ ] "Hey Rascal" wake word, opt-in and off by default

**Done when:** the pet on the board is something you want to keep looking at.

## Stage E · World

- [ ] The phone attaches places to thoughts (coarse cells; raw location stays on the phone)
- [ ] Nearby Rascals over Bluetooth become encounters
- [ ] Place and time mosaic in the vault platform

**Done when:** your vault shows where your thoughts happened and who was near. Games come later, on top of encounters.

## Open questions

- Where the inbox runs for the pilot: the laptop on home Wi-Fi, or a small hosted service.
- Exact place cell size (see ADR 0007).
