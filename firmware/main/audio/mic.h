#pragma once
#include <stddef.h>
#include <stdint.h>

/*
 * The two microphones, mixed to the 16 kHz mono 16-bit audio the inbox and Whisper expect.
 * A recording lives in PSRAM until mic_take() hands it over.
 */
#define MIC_SAMPLE_RATE 16000

void mic_init(void);
void mic_start(void);

/** Stops recording. Returns a WAV file (header + samples) the caller must free(), or NULL. */
uint8_t *mic_take(size_t *wav_len, uint32_t *duration_ms);
