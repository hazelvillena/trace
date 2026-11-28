# Data model

The shapes of the data that move between parts. This page explains them; the JSON Schemas in [`contracts/schemas`](../contracts/schemas) are the source of truth, with examples in [`contracts/examples`](../contracts/examples). Change the schema first, then this page.

## The flow

```
pet ──Capture──▶ inbox ──▶ Thought ──▶ vault (app)
 ▲                 │                    ├─ Theme
 └──CaptureAck─────┘                    ├─ Link
 ▲                                      ├─ Place      (from the phone)
 └──Digest (recent thoughts, mood)──────└─ Encounter  (from nearby Rascals)
```

## Rules for every record

- `id`: a ULID (sorts by time, can be made offline, on the device).
- `schemaVersion`: an integer, currently `1` for every record. Readers accept older versions.
- Times are ISO 8601 in UTC, with the capture's `timezone` kept next to them.
- **Raw never changes.** Audio, typed text and what the device measured are written once. A transcript made from audio is derived: it carries provenance and can be redone.
- **Derived fields carry provenance.** Anything a processor produced records `processor`, `version` and `at`, so it can be redone. Manual edits use `processor: user` and are never overwritten.

## Capture (pet → inbox)

Only what the device actually knows. No location, no meaning.

| Field | Type | Notes |
|---|---|---|
| `id` | ULID | made on the device |
| `schemaVersion` | int | |
| `deviceId` | string | `dev_` + lowercase id, stable per board |
| `firmware` | string | version |
| `capturedAt` | time | from the board's clock |
| `timezone` | string | set when the board is paired |
| `durationMs` | int | |
| `trigger` | enum | `tap` · `hold` · `gesture` |
| `motion` | enum | `still` · `walking` · `moving` |
| `nearby` | string[] | anonymous IDs of Rascals seen over Bluetooth |
| `battery` | number | 0–1 |
| `audio` | {format, sampleRateHz, channels, bytes} | describes the audio bytes, which travel next to the record (Opus or WAV) |

## CaptureAck (inbox → pet)

| Field | Type | Notes |
|---|---|---|
| `id` | ULID | the Capture's id |
| `status` | enum | `received` · `ready` · `failed` |
| `kind` | enum | see Thought |
| `mood` | Mood | the pet reacts to it |
| `title` | string | ≤ 24 characters, fits the round screen |

## Thought (the unit in the vault)

| Group | Field | Type | Notes |
|---|---|---|---|
| Identity | `id`, `schemaVersion`, `createdAt`, `timezone` | | |
| | `status` | enum | `captured` · `processing` · `ready` · `failed` |
| Source | `source.kind` | enum | `device` · `app` · `agent` · `import` |
| | `source.id` | string | device id or agent name |
| Raw | `audio` | {path, durationMs, format} | file name next to the Markdown file; required when the source is a device |
| | `transcript` | {text, language} | from audio (derived), or the typed or agent text itself (raw) |
| Meaning | `title` | string | ≤ 80 characters |
| | `shortTitle` | string | ≤ 24 characters, for Rascal's screen and the Digest |
| | `summary` | string | one or two sentences |
| | `kind` | enum | `idea` · `todo` · `question` · `feeling` · `memory` · `note` |
| | `topics` | slug[] | open tags, lowercase, e.g. `charm-casing` |
| | `todos` | {text, done}[] | |
| | `mood` | Mood | |
| Context | `timeOfDay` | enum | `morning` · `afternoon` · `evening` · `night` |
| | `motion` | enum | from the Capture |
| | `placeId` | string? | attached by the phone |
| | `encounterIds` | string[] | |
| Structure | `themeIds` | string[] | from clustering |
| | `links` | Link[] | |
| Provenance | `derived` | {field: {processor, version, at}} | |
| Privacy | `visibility` | enum | `private` (default) · `shareable` |

A `ready` thought must have `transcript`, `title`, `summary`, `kind` and `mood`.

**Mood:** `valence` (−1 to 1), `energy` (0 to 1), `label` (one word). Drives colour on the map and the pet's behaviour.

### Categorisation: three layers

1. **`kind`**: a small fixed set. Changes the marker on the map. Add a kind only with an ADR.
2. **`topics`**: open tags. Normalised to slugs so near-duplicates merge.
3. **Themes**: emerge from clustering, never assigned by hand. They are the big nodes and colonies on the map.

## Link

| Field | Type | Notes |
|---|---|---|
| `to` | ULID | another thought |
| `type` | enum | `topic` · `time` · `place` · `encounter` · `followup` · `mention` |
| `weight` | number | 0–1 |

Each link type has its own thread colour on the map.

## Theme

`id`, `label`, `count`, `firstSeen`, `lastSeen`, `position` {x, y}. Positions are stored so the map stays stable and grows like geography.

## Place (world)

`id` (a coarse grid cell, `<system>:<cell>`, e.g. `cell:dr5ru7`), `firstVisit`, `visits`, `name` (optional, given by you). Fine tiles for the world map stay on the phone. See ADR 0007.

## Encounter (world)

`id`, `at`, `rascalId` (a friend's Rascal's public id, `rs_...`, never the rotating Bluetooth id), `placeId`. Games, if any, build on top of this later.

## Digest (app → pet)

`recent`: up to 5 of {id, title, kind}; `mood`: the vault's recent overall mood. What the pet shows when you ask it to remember.

## On disk

```
vault/
  2026/11/27/01JD...X.md      front matter = the Thought, body = transcript
  2026/11/27/01JD...X.opus    the audio
  .trace/index.sqlite         search, embeddings, links, layout (rebuildable, never synced as truth)
```
