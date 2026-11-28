#pragma once
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

/*
 * Captures wait in flash until the inbox has them (ADR 0015), so a thought survives no Wi-Fi,
 * a sleeping laptop or a reboot. One .wav and one .meta file per capture.
 */

typedef struct {
    char name[16];          /* file stem */
    int64_t captured_at_ms; /* wall clock, 0 if the clock was not set yet */
    int64_t uptime_ms;      /* time since boot when captured */
    uint32_t boot;          /* which boot captured it */
    uint32_t duration_ms;
    size_t bytes;
} outbox_item_t;

bool outbox_init(void);
bool outbox_put(const uint8_t *wav, size_t len, uint32_t duration_ms);

/** The oldest waiting capture, or false if none. */
bool outbox_peek(outbox_item_t *item);
uint8_t *outbox_read_audio(const outbox_item_t *item);
void outbox_remove(const outbox_item_t *item);
int outbox_count(void);

/** This boot's number, so captures made before a reboot are recognised. */
uint32_t outbox_boot(void);
