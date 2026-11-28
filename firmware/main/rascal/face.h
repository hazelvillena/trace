#pragma once
/*
 * Rascal's face, drawn from design/pet (rascal.json): soft breathing body, eyes with expressions, deliberate motion.
 * Every function takes the display lock itself; call from any task, never from an LVGL callback.
 */

typedef enum {
    FACE_IDLE,      /* slow breathing, blinking */
    FACE_LISTENING, /* leans in and glows while held */
    FACE_SENDING,   /* gathers itself while the audio goes out */
    FACE_GOT_IT,    /* the inbox has it */
    FACE_FAILED,    /* could not keep it */
} face_state_t;

/** Creates Rascal on the active screen. Call once after the display starts. */
void face_init(void);

void face_set_state(face_state_t state);

/** Reacts to a filed thought: colour from valence (-1..1), speed from energy (0..1), and its short title. */
void face_react(float valence, float energy, const char *short_title);

/** A small dot that shows Rascal cannot reach the inbox; captures wait until it can. */
void face_set_offline(int offline);
