# 0006 · Wi-Fi for data, Bluetooth for nearby Rascals

Status: Accepted · Date: 2026-11-27

## Context
The pet sends audio (needs bandwidth) and meets friends' Rascals in person (needs proximity).

## Decision
Wi-Fi carries captures and digests. Bluetooth LE is used to sense nearby Rascals, and later to hand the pet Wi-Fi details during setup. For the pilot, Wi-Fi details live in a firmware config that is never committed.

## Consequences
- Bluetooth is not needed until Stage E.
- Nearby IDs are anonymous and rotate; a friend's Rascal's public id is only resolved in the app.
