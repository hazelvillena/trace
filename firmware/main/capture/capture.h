#pragma once
#include <stddef.h>
#include <stdint.h>

/*
 * The Capture record (contracts/schemas/capture.schema.json), written by hand for now.
 * Generated C types replace this when the contracts gain a C generator (docs/PLAN.md).
 */

/** A new ULID for time `epoch_ms`. out needs 27 bytes. */
void capture_new_id(int64_t epoch_ms, char out[27]);

/** "dev_" + the board's MAC in lowercase hex, e.g. dev_b81f3fd76000. out needs 17 bytes. */
void capture_device_id(char out[17]);

/** Writes the Capture JSON. Returns its length, or -1 if `out` is too small. */
int capture_json(char *out, size_t size, const char *id, int64_t captured_at_ms, uint32_t duration_ms, size_t audio_bytes);

/** base64url without padding, as the inbox's Trace-Capture header wants. Returns length or -1. */
int capture_base64url(const char *in, size_t in_len, char *out, size_t out_size);
