# 0015 · Talking to Rascal: hold to talk, instant answer, never lose a thought

Status: Accepted · Date: 2026-11-28

## Context
Capture must feel instant and deliberate, and work even when the inbox is asleep or out of reach. Filing a thought takes about 10 seconds.

## Decision
- **Hold to talk.** Press the screen for 1 second: Rascal leans in and glows, and listens while you hold. Let go to send.
- **Answer in two steps.** The inbox answers `received` as soon as the audio lands, then files the thought in the background. Rascal shows "got it" at once, and reacts with the mood and short title when the thought is `ready`.
- **Never lose a thought.** Rascal keeps each capture in its flash until the inbox has it, and retries when the inbox is reachable again (16 MB holds about an hour of compressed voice).
- **The laptop is the pilot inbox,** started automatically at login. A home server or a hosted inbox can replace it later; Rascal only knows the inbox's URL.
- **"Hey Rascal" comes later (Stage D), opt-in.** On-device wake word, off by default, a visible dot while it is on, off when Rascal is face down.

## Consequences
- The inbox keeps a received capture before filing it, and files received captures again after a restart.
- Rascal asks the inbox for the ack until it is `ready` or `failed`.
- Captures use `trigger: hold`; a wake word will add a new trigger value.
