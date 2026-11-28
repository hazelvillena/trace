# Rascal firmware

ESP-IDF ≥ 6.1 firmware for the Waveshare ESP32-S3-Touch-AMOLED-1.75 ([docs/HARDWARE.md](../docs/HARDWARE.md)), built on Waveshare's board package.

**What it does now:** hold the screen for 1 second, talk, let go (ADR 0015). The recording is kept in flash, sent to the inbox over Wi-Fi, and Rascal reacts when the thought is filed. A small orange dot means captures are waiting for the inbox.

```
main/
  app/        state machine: one queue, one task, no races
  rascal/     face (from design/pet), motion (C port of design/pet/src/motion.ts), hold-to-talk
  rascal/generated/  Rascal's images and settings from rascal.json (npm run pet:assets, not committed)
  audio/      the two mics → 16 kHz mono WAV in PSRAM
  capture/    Capture JSON + ULID (mirrors contracts/), and the outbox in flash
  net/        Wi-Fi, network time, the inbox client, the sender
```

## Setup

```bash
. ~/esp/esp-idf/export.sh
cp sdkconfig.defaults.local.example sdkconfig.defaults.local   # Wi-Fi, inbox URL, token (never committed)
(cd .. && npm run pet:assets)                                  # Rascal's images, from design/pet
idf.py build
idf.py -p /dev/cu.usbmodem1101 flash monitor
```

After changing `sdkconfig.defaults*`, delete `sdkconfig` before building so the new values apply. The inbox must be running on the laptop (`npm run inbox` at the repo root).

## Notes

- The Capture JSON is written by hand in `capture/capture.c`; keep it in step with `contracts/schemas/capture.schema.json` until C types are generated.
- `idf.py flash` also writes Rascal's images into the `rascal` partition. After changing `rascal.json`, run `npm run pet:assets` and flash again.
- The storage partition is formatted on first boot.
- `motion.c` mirrors `design/pet/src/motion.ts`; change both together.
- The factory demo can be restored from `backups/` (see HARDWARE.md).
