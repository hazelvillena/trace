#include "rascal/motion.h"

#include <math.h>
#include "esp_random.h"
#include "rascal/generated/rascal_form.h"

static float rand01(void)
{
    return (float)(esp_random() & 0xffffff) / (float)0x1000000;
}

static uint32_t between(uint32_t a, uint32_t b)
{
    return a + (uint32_t)(rand01() * (float)(b - a));
}

static void look_at(motion_t *m, float x, float y)
{
    float dx = x - m->x, dy = y - m->y;
    float len = sqrtf(dx * dx + dy * dy);
    if (len < 1e-3f) len = 1;
    m->gaze_tx = dx / len;
    m->gaze_ty = dy / len;
}

static void press(motion_t *m, float amount, float nx, float ny)
{
    if (amount > m->squash) {
        m->squash = amount;
        m->nx = nx;
        m->ny = ny;
    }
}

void motion_init(motion_t *m)
{
    *m = (motion_t){ .ny = 1, .action = MOTION_REST };
}

static void choose(motion_t *m, uint32_t now)
{
    switch (m->action) {
    case MOTION_REST: {
        m->to_wall = rand01() < RASCAL_CHANCE_WALL;
        float a = rand01() * 2 * (float)M_PI;
        float r = m->to_wall ? RASCAL_FREE_RADIUS + 12 : RASCAL_FREE_RADIUS * (0.25f + 0.65f * sqrtf(rand01()));
        m->tx = cosf(a) * r;
        m->ty = sinf(a) * r;
        look_at(m, m->tx, m->ty);
        m->action = MOTION_LOOK;
        m->until_ms = now + RASCAL_LOOK_MS;
        break;
    }
    case MOTION_LOOK:
        m->action = MOTION_CROUCH;
        m->until_ms = now + RASCAL_CROUCH_MS;
        press(m, RASCAL_HOP_SQUASH, 0, 1);
        break;
    case MOTION_CROUCH:
        m->action = MOTION_GO;
        m->until_ms = now + 2500;
        break;
    case MOTION_GO:
    case MOTION_WALL:
        if (m->action == MOTION_GO && m->to_wall) {
            m->action = MOTION_WALL;
            m->until_ms = now + between(RASCAL_WALL_MIN_MS, RASCAL_WALL_MAX_MS);
            break;
        }
        if (m->action == MOTION_WALL) {
            m->tx = m->x * 0.6f;
            m->ty = m->y * 0.6f;
        }
        m->action = MOTION_REST;
        m->until_ms = now + between(RASCAL_REST_MIN_MS, RASCAL_REST_MAX_MS);
        if (rand01() < RASCAL_CHANCE_LOOK_AROUND) {
            m->gaze_tx = rand01() * 2 - 1;
            m->gaze_ty = (rand01() * 2 - 1) * 0.5f;
        } else {
            m->gaze_tx = m->gaze_ty = 0;
        }
        break;
    }
}

void motion_step(motion_t *m, float dt, uint32_t now, bool centre)
{
    if (centre) {
        m->tx = m->ty = 0;
        m->gaze_tx = m->gaze_ty = 0;
        m->action = MOTION_GO;
        m->to_wall = false;
        m->until_ms = now + 600;
    } else {
        float rx = m->tx - m->x, ry = m->ty - m->y;
        bool arrived = m->action == MOTION_GO && sqrtf(rx * rx + ry * ry) < 3 && sqrtf(m->vx * m->vx + m->vy * m->vy) < 8;
        if ((int32_t)(now - m->until_ms) >= 0 || arrived) choose(m, now);
    }

    if (m->action == MOTION_GO || m->action == MOTION_WALL || m->action == MOTION_REST) {
        float k = RASCAL_STIFFNESS;
        float c = 2 * sqrtf(k) * RASCAL_DAMPING;
        m->vx += ((m->tx - m->x) * k - m->vx * c) * dt;
        m->vy += ((m->ty - m->y) * k - m->vy * c) * dt;
    }
    m->x += m->vx * dt;
    m->y += m->vy * dt;

    float dist = sqrtf(m->x * m->x + m->y * m->y);
    if (dist > RASCAL_FREE_RADIUS) {
        float nx = m->x / dist, ny = m->y / dist;
        float into = m->vx * nx + m->vy * ny;
        m->x = nx * RASCAL_FREE_RADIUS;
        m->y = ny * RASCAL_FREE_RADIUS;
        if (into > 0) {
            m->vx -= into * nx;
            m->vy -= into * ny;
        }
        float hit = into / 120;
        press(m, m->action == MOTION_WALL ? RASCAL_WALL_SQUASH : (hit > 1 ? 1 : hit), nx, ny);
        if (m->action == MOTION_WALL) {
            m->gaze_tx = nx;
            m->gaze_ty = ny;
        }
    }

    float rx = m->tx - m->x, ry = m->ty - m->y;
    if (m->action == MOTION_GO && sqrtf(rx * rx + ry * ry) < 10 && sqrtf(m->vx * m->vx + m->vy * m->vy) > 40) {
        press(m, RASCAL_LAND_SQUASH * 0.6f, 0, 1);
    }

    bool holding = (m->action == MOTION_WALL && dist >= RASCAL_FREE_RADIUS - 0.5f) || m->action == MOTION_CROUCH;
    if (!holding) m->squash -= m->squash * RASCAL_SQUASH_SPRING * dt;

    float g = RASCAL_GAZE_SPEED * dt;
    if (g > 1) g = 1;
    m->gaze_x += (m->gaze_tx - m->gaze_x) * g;
    m->gaze_y += (m->gaze_ty - m->gaze_y) * g;
}

void motion_scale(const motion_t *m, int32_t *scale_x, int32_t *scale_y)
{
    /* Axis-aligned version of the preview's squash: cheap on the board, same feel. */
    float s = m->squash * RASCAL_SQUASH_AMOUNT;
    float ax = fabsf(m->nx), ay = fabsf(m->ny);
    *scale_x = (int32_t)(256 * (1 - s * ax + 0.6f * s * ay));
    *scale_y = (int32_t)(256 * (1 - s * ay + 0.6f * s * ax));
}
