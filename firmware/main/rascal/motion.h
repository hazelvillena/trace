#pragma once
#include <stdbool.h>
#include <stdint.h>

/*
 * Rascal moves with intent: rest, look where it wants to go, crouch, go, land; sometimes it
 * presses into the wall and looks out. Held, it looks at you and comes to the middle.
 * A C port of design/pet/src/motion.ts, with its settings generated from rascal.json.
 */

typedef enum { MOTION_REST, MOTION_LOOK, MOTION_CROUCH, MOTION_GO, MOTION_WALL } motion_action_t;

typedef struct {
    float x, y, vx, vy;
    float squash, nx, ny;      /* squash amount (0..1) and the direction it is pressed from */
    float gaze_x, gaze_y;      /* where the eyes look, -1..1 */
    float gaze_tx, gaze_ty;
    float tx, ty;              /* where it is going */
    motion_action_t action;
    uint32_t until_ms;
    bool to_wall;
} motion_t;

void motion_init(motion_t *m);

/** Advances by dt seconds at time now_ms. centre: held, so come to the middle and look ahead. */
void motion_step(motion_t *m, float dt, uint32_t now_ms, bool centre);

/** Squash as LVGL scales (256 = 1.0) along x and y. */
void motion_scale(const motion_t *m, int32_t *scale_x, int32_t *scale_y);
