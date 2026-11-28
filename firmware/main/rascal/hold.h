#pragma once
/*
 * Hold to talk (ADR 0015): hold the screen for CONFIG_TRACE_HOLD_MS to start, let go to send.
 * Callbacks run in the LVGL task: keep them short and never touch the face from them.
 */

typedef struct {
    void (*on_hold_start)(void); /* held long enough: start listening */
    void (*on_hold_end)(void);   /* let go after listening started */
} hold_callbacks_t;

void hold_init(const hold_callbacks_t *callbacks);
