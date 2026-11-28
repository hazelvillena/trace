#pragma once
#include "net/inbox.h"

/*
 * Sends waiting captures to the inbox whenever Wi-Fi and the clock allow, oldest first,
 * then follows each one until it is filed. Results arrive through the callbacks.
 */
typedef struct {
    void (*on_received)(void);           /* the inbox has it: Rascal says "got it" */
    void (*on_filed)(const ack_t *ack);  /* ready or failed */
    void (*on_reachable)(bool reachable);
} sender_callbacks_t;

void sender_start(const sender_callbacks_t *callbacks);

/** Wakes the sender after a new capture was kept. */
void sender_kick(void);
