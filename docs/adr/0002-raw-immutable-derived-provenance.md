# 0002 · Raw data never changes; derived data carries provenance

Status: Accepted · Date: 2026-11-27

## Context
AI providers and models will change. We want to reprocess old thoughts with better ones without losing what was actually said.

## Decision
Raw data (audio, typed or agent text, what the device measured) is written once and never edited. A transcript made from audio is derived, so a better speech model can redo it. Every field the AI produced records `processor`, `version` and `at` under `derived`.

## Consequences
- The whole vault can be reprocessed when a provider changes; only stale steps rerun.
- Manual edits by the user to derived fields are marked `processor: user` and are never overwritten by reprocessing.
