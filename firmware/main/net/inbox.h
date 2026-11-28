#pragma once
#include <stddef.h>
#include <stdint.h>

/* The inbox's HTTP surface (services/inbox/src/protocol.ts), as Rascal uses it. */

typedef enum { ACK_RECEIVED, ACK_READY, ACK_FAILED, ACK_UNKNOWN } ack_status_t;

typedef struct {
    char id[27];
    ack_status_t status;
    char title[32];
    char kind[12];
    float valence, energy;
} ack_t;

/** Sends a capture. Returns the HTTP status (0 if the inbox could not be reached) and fills `ack`. */
int inbox_send(const char *capture_json, const uint8_t *wav, size_t len, ack_t *ack);

/** Asks for the current ack of a capture. Returns the HTTP status (0 if unreachable). */
int inbox_ack(const char *id, ack_t *ack);
