# Context

Read this first. Keep it current: if a decision changes, update this page and add an ADR.

## The problem

Personal vaults (Obsidian, Notion) are only as good as what gets into them, and the only way in is to sit down, open an app and type. Most thoughts happen while you walk, talk or make something, and are gone before you reach a keyboard. The vault is not the hard part. Reaching it is.

## The idea

The pet is called **Rascal**. It grew out of Charmers; in Trace, every pet is a Rascal.

Trace gives the vault a new way in, with as little friction as possible.

| Part | Role |
|---|---|
| **Rascal** (the pet) | A small creature on a round screen. The way in: hold for a second, talk, let go. Also the playful side: it reacts to you, to the time of day and to motion, builds your world as you go, and meets friends' Rascals. |
| **Inbox** | A thin mailbox. Receives what the pet captured, turns voice into a thought, and holds it only until the app collects it. |
| **Vault** | Lives in the app, on phone and desktop. A visual map of your thoughts: themes, clusters and links you can explore. |
| **Agents** | Claude, Codex and any MCP client read and add to the vault. |

Pilot user: one person (Hazel). Built so more users and more ways in can follow.

## Organised for everyone

Agents are an extra, never a requirement (ADR 0014).

1. **Trace organises for you**: every thought is understood automatically. Nothing to set up.
2. **Useful with no AI**: always organised by time, place, who was near and kind.
3. **Agents as a power-up**: Claude, Codex or any MCP client can ask, re-file and dig deeper.

For the pilot, everything runs on the laptop: Whisper for speech, a local model through Ollama for understanding (ADR 0013).

## Two visual worlds

They share data, not looks.

- **The platform (vault)**: paper, soft translucent colonies, fine coloured threads, halftone and grain, a natural palette (green, sky blue, pink) with orange for what is alive. References: a mycorrhizal network map, a riso bloom map, a grainy pixel mosaic with tiny caps labels. Visual first, easy to explore, never an Obsidian hairball.
- **Rascal (the pet)**: a black AMOLED screen. A soft, fluid creature, mesmerising and not generic: a blurred gradient body (no hard edges, like light through jelly), a fluid silhouette drawn from the Charmers shells C1–C5 with small soft limbs, and tiny simple eyes. References: soft translucent blob creatures in blue-lilac and mint-green gradients, glowing in darkness. Not a robot face: no big glowing disc with two eyes. Just eyes, no nose or mouth: crisp outlined eyes in Rascal's own colours that make every expression (wide, closed, happy, sad), and a body that moves with intent around its round screen: it looks where it wants to go, gathers itself, scoots there, presses into the walls. Its colours, and later more of its form, are attributes that can change procedurally (each Rascal its own). Defined in [design/pet](../design/pet/README.md).

## Principles

1. **Frictionless.** Capture takes a second. Nothing to set up, nothing to file.
2. **Yours.** Plain files, local first, portable, readable without Trace.
3. **Privacy you can see.** Rascal only listens while you hold it, and shows it. Face down means asleep and the mic is off. Raw locations never leave the phone.
4. **Swappable parts.** Each boundary is a contract. Backend, AI provider, UI and device can change without the others noticing.
5. **Clean and reusable.** Small modules, one source of truth per thing, no duplicated logic.

## Hardware

Waveshare ESP32-S3 1.75" round AMOLED touch board: 466×466, QSPI display, capacitive touch, 6-axis motion sensor, real-time clock, power management for a battery, two microphones, speaker. ESP32-S3 rev v0.2, 16 MB flash, 8 MB PSRAM. Shows up as `/dev/cu.usbmodem1101`. Chips and pins: [HARDWARE.md](HARDWARE.md).

## Related projects

- `charm` (Clayground): shapes the Charmers body and casing. Source of the C1–C5 outlines Rascal draws on.
- `charmers-hack`: the hackathon Charmers (band, voice to Notion, Flutter app, world map). Trace takes ideas from it but does not reuse its app.
