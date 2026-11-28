# 0008 · Platform and pet are separate visual worlds

Status: Accepted · Date: 2026-11-27

## Context
The vault is for exploring and reflecting; the pet is alive, social and on a black AMOLED screen.

## Decision
Two design folders that share no visual tokens: `design/platform` (paper, colonies, threads, halftone, grain, natural palette with an orange accent) and `design/pet` (light in darkness; forms drawn from the Charmer shells C1–C5). They share data only: kind and mood mean the same thing in both.

## Consequences
- Each can be redesigned without touching the other.
- The pet's forms, moods and motion are data, read by both the browser prototype and the firmware.
