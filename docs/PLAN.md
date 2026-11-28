# Plan

The MVP in five stages. Each stage ends in something that works end to end. Tick boxes as they land; keep "Done when" honest.

The first goal is **voice to vault**: speak, and the thought appears in the vault, categorised and linked. Everything else builds on that path.

## Stage A · Foundation

- [x] Back up the board's factory flash and read the eFuses (read-only, into `backups/`)
- [ ] `contracts/`: JSON Schemas for Capture, CaptureAck, Thought, Theme, Link, Place, Encounter, with examples
- [ ] Generate TypeScript types (and C structs for the firmware) from the schemas
- [ ] Validation tests: every example passes its schema
- [ ] `packages/vault-core`: write and read thoughts as Markdown + audio, rebuildable index

**Done when:** a thought written by `vault-core` validates against the schema and reads back unchanged.

## Stage B · Voice to vault

- [ ] `packages/brain`: one interface (transcribe, understand, embed), first provider behind it
- [ ] `services/inbox`: receive a Capture, run brain, return a CaptureAck, hold the Thought until collected
- [ ] Laptop mic first: a small script records, sends a Capture, and the thought lands in the vault
- [ ] Firmware: wipe the factory demo, ESP-IDF set up, display, touch, mic, Wi-Fi
- [ ] Board capture: tap, talk, stop talking, upload; a minimal pet shows listening, thinking, got it

**Done when:** you tap the board, say a sentence, and within seconds a categorised thought is in the vault and the pet reacts.

## Stage C · The vault platform + MCP

- [ ] `design/platform`: tokens, palette, textures (halftone, grain), type, motion
- [ ] Linking and themes in `vault-core`, stable layout (positions persist)
- [ ] `apps/vault`: the map with three zoom levels (colonies and themes, threads, the thought itself)
- [ ] Thought view: audio, transcript, summary, relatives light up on the map
- [ ] Search that lights up the map; works on desktop and phone
- [ ] `apps/mcp`: `search`, `get`, `recent`, `themes`, `related`, `places`, `add_thought`; tested with Claude and Codex

**Done when:** you can explore a real vault of your own voice notes on desktop and phone, and ask Claude about it.

## Stage D · The pet

- [ ] `design/pet`: forms drawn from the C1–C5 outlines, moods, motion rules, all as data
- [ ] Browser prototype on a black 466×466 circle: breathing, gaze, blinking, mood, time of day, simulated tilt and shake
- [ ] Lock the look in the browser, then port it to the board
- [ ] Motion: tilt flows, shake scatters, pick up wakes, face down sleeps (mic off)
- [ ] Recall: double-tap shows your recent thoughts on the screen

**Done when:** the pet on the board is something you want to keep looking at.

## Stage E · World

- [ ] The phone attaches places to thoughts (coarse cells; raw location stays on the phone)
- [ ] Nearby Charmers over Bluetooth become encounters
- [ ] Place and time mosaic in the vault platform

**Done when:** your vault shows where your thoughts happened and who was near. Games come later, on top of encounters.

## Open questions

- AI provider for transcription and understanding (kept behind `brain`).
- Where the inbox runs for the pilot: the laptop on home Wi-Fi, or a small hosted service.
- Exact place cell size (see ADR 0007).
