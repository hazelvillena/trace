# Hardware

Rascal's board: **Waveshare ESP32-S3-Touch-AMOLED-1.75**. Source: Waveshare's wiki and its official board-support package (BSP) `waveshare/esp32_s3_touch_amoled_1_75` 3.0.1 (ESP-IDF ≥ 5.5). Firmware uses that BSP instead of hand-written drivers (ADR 0011).

## Chips

| Part | Chip | Bus |
|---|---|---|
| SoC | ESP32-S3 rev v0.2, 16 MB flash, 8 MB PSRAM | |
| Display | CO5300 AMOLED, 466×466 round | QSPI |
| Touch | CST9217 | I2C |
| Motion | QMI8658 6-axis | I2C |
| Clock | PCF85063 RTC | I2C |
| Power | AXP2101 (battery charging, rails) | I2C |
| IO expander | TCA9554 (address 000) | I2C |
| Microphones | dual mics through ES7210 | I2S + I2C |
| Speaker | ES8311 codec + amplifier | I2S + I2C |
| Storage | microSD (SDMMC 1-bit) | |

## Pins (from the BSP)

| Function | GPIO |
|---|---|
| I2C SDA / SCL | 15 / 14 |
| Display CS / CLK | 12 / 38 |
| Display D0–D3 | 4, 5, 6, 7 |
| Display reset | 39 |
| Touch reset / interrupt | 40 / 11 |
| I2S MCLK / BCLK / WS | 42 / 9 / 45 |
| I2S data out (speaker) / in (mics) | 8 / 10 |
| Speaker amplifier enable | 46 |
| microSD D0 / CMD / CLK | 3 / 1 / 2 |

## On this Mac

- Port: `/dev/cu.usbmodem1101` (built-in USB-Serial/JTAG).
- Toolchain: ESP-IDF v6.1.1 in `~/esp/esp-idf` (activate with `. ~/esp/esp-idf/export.sh`).
- Factory flash backup: `backups/factory-flash-16MB.bin` (not committed). Restore with `esptool --port /dev/cu.usbmodem1101 write-flash 0 backups/factory-flash-16MB.bin`.
- eFuses: never written (ADR 0011).
