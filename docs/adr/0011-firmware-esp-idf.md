# 0011 · Firmware on ESP-IDF; factory backup, eFuses never written

Status: Accepted · Date: 2026-11-27

## Context
The pet must be fluid on a 466×466 QSPI AMOLED with no graphics chip, and use touch, motion, mics, speaker and Wi-Fi. The board ships with a factory demo.

## Decision
Firmware uses ESP-IDF (with LVGL where it helps), with drivers behind small interfaces in `firmware/drivers/`. Before the first flash, the full factory flash is backed up to `backups/` (not committed) and the eFuses are read for the record. eFuses are never written.

## Consequences
- The factory demo can always be restored from the backup.
- Rendering is planned around partial redraws and precomputed glow to stay fluid.
- Another board means new drivers, not a new pet.
