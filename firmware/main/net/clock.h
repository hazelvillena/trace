#pragma once
#include <stdbool.h>
#include <stdint.h>

/** Starts network time. The clock is unknown until the first sync. */
void clock_start(void);
bool clock_is_set(void);

/** Milliseconds since 1970 (UTC). Only meaningful when clock_is_set(). */
int64_t clock_now_ms(void);

/** Milliseconds since boot, always available. */
int64_t clock_uptime_ms(void);

/** ISO 8601 in UTC without fractions, e.g. 2026-11-28T14:05:12Z. out needs 21 bytes. */
void clock_format_iso(int64_t epoch_ms, char out[21]);
