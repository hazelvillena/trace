# 0007 · Places are coarse cells attached by the phone

Status: Accepted · Date: 2026-11-27

## Context
World building needs location. The board has no GPS, and precise location stored with personal thoughts is sensitive.

## Decision
The phone attaches a place to a thought by matching `capturedAt` with its own location history. Thoughts store a coarse grid cell (about a city block). Fine tiles for the world map, and raw coordinates, stay on the phone.

## Consequences
- The device never knows where you are.
- The exact cell system and size are chosen in Stage E; changing it later means re-deriving `placeId`, which ADR 0002 allows.
