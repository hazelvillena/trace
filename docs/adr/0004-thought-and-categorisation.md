# 0004 · The Thought and three layers of categorisation

Status: Accepted · Date: 2026-11-27

## Context
A thought is audio, transcript and summary together. It needs to be categorised enough to map and search, without the user ever filing anything.

## Decision
One `Thought` record holds all three (see [DATA.md](../DATA.md)). Categorisation has three layers:
1. `kind`, a small fixed set: idea, todo, question, feeling, memory, note.
2. `topics`, open tags normalised to slugs.
3. Themes, emerging from clustering, never assigned by hand.
Plus `mood` (valence, energy, label) and context (time of day, motion, place, encounters).

## Consequences
- Adding a `kind` needs an ADR; topics and themes grow freely.
- Mood and kind feed both the map's look and the pet's behaviour.
