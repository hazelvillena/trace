#include "rascal/face.h"

#include "bsp/esp-bsp.h"
#include "esp_log.h"
#include "esp_partition.h"
#include "lvgl.h"
#include "rascal/generated/rascal_form.h"
#include "rascal/motion.h"

/*
 * Rascal from design/pet (rascal.json): pre-rendered breathing frames and eye sprites read straight
 * from flash; the look (tint, fade, pace), the expression and the motion are layered on top.
 * Only cheap operations per frame: swap images, move them, and squash the body when it presses.
 */

static const char *TAG = "face";

#define MOTION_TICK_MS 33

static lv_image_dsc_t s_frames[RASCAL_FRAMES];
static lv_image_dsc_t s_sprites[RASCAL_SPRITE_COUNT];
static lv_obj_t *s_body, *s_eyes[2], *s_title, *s_dot;
static lv_timer_t *s_frame_timer, *s_blink_timer, *s_title_timer;
static rascal_look_t s_look;
static motion_t s_motion;
static int s_frame;
static bool s_blinking, s_centre, s_ready;
static uint32_t s_last_tick;

static lv_image_dsc_t image(const uint8_t *data, int size)
{
    return (lv_image_dsc_t){
        .header = { .magic = LV_IMAGE_HEADER_MAGIC, .cf = LV_COLOR_FORMAT_RGB565A8, .w = size, .h = size, .stride = size * 2 },
        .data_size = (uint32_t)size * size * 3,
        .data = data,
    };
}

static bool map_images(void)
{
    const esp_partition_t *part = esp_partition_find_first(ESP_PARTITION_TYPE_DATA, 0x40, "rascal");
    const void *base;
    esp_partition_mmap_handle_t handle;
    if (!part || esp_partition_mmap(part, 0, RASCAL_BLOB_BYTES, ESP_PARTITION_MMAP_DATA, &base, &handle) != ESP_OK) {
        ESP_LOGE(TAG, "Rascal's images are not in flash (idf.py flash writes them)");
        return false;
    }
    const uint8_t *blob = base;
    for (int i = 0; i < RASCAL_FRAMES; i++) s_frames[i] = image(blob + (size_t)i * RASCAL_FRAME_BYTES, RASCAL_SIZE);
    for (int i = 0; i < RASCAL_SPRITE_COUNT; i++) s_sprites[i] = image(blob + RASCAL_SPRITE_OFFSET[i], RASCAL_SPRITE_SIZE[i]);
    return true;
}

/* Everything that follows the body: its position, squash, and the eyes. Display lock held. */
static void place(void)
{
    const rascal_expr_t *expr = &RASCAL_EXPRESSIONS[s_look.expression];
    int bx = (int)s_motion.x, by = (int)s_motion.y;
    lv_obj_align(s_body, LV_ALIGN_CENTER, bx, by);

    int32_t sx, sy;
    motion_scale(&s_motion, &sx, &sy);
    lv_image_set_scale_x(s_body, sx);
    lv_image_set_scale_y(s_body, sy);

    rascal_sprite_t eye = s_blinking && expr->eye == RASCAL_SPRITE_EYE_OPEN ? RASCAL_SPRITE_EYE_CLOSED : expr->eye;
    int32_t ex = 256, ey = 256;
    if (eye == RASCAL_SPRITE_EYE_OPEN) {
        if (expr->eye_scale > 100) ex = ey = 256 * expr->eye_scale / 100;
        else ey = 256 * expr->eye_scale / 100;
    }
    int gx = (int)(s_motion.gaze_x * RASCAL_GAZE_PX);
    int gy = (int)(s_motion.gaze_y * RASCAL_GAZE_PX * 0.7f);
    for (int i = 0; i < 2; i++) {
        if (lv_image_get_src(s_eyes[i]) != &s_sprites[eye]) lv_image_set_src(s_eyes[i], &s_sprites[eye]);
        lv_image_set_scale_x(s_eyes[i], ex);
        lv_image_set_scale_y(s_eyes[i], ey);
        int dx = RASCAL_EYES[s_frame][0] * sx / 256 * (i == 0 ? -1 : 1);
        int dy = RASCAL_EYES[s_frame][1] * sy / 256 + expr->eye_drop;
        lv_obj_align(s_eyes[i], LV_ALIGN_CENTER, bx + dx + gx, by + dy + gy);
    }
}

static void next_frame(lv_timer_t *t)
{
    s_frame = (s_frame + 1) % RASCAL_FRAMES;
    lv_image_set_src(s_body, &s_frames[s_frame]);
}

static void move(lv_timer_t *t)
{
    uint32_t now = lv_tick_get();
    float dt = (now - s_last_tick) / 1000.0f;
    s_last_tick = now;
    if (dt > 0.1f) dt = 0.1f;
    motion_step(&s_motion, dt, now, s_centre);
    place();
}

static void end_blink(lv_timer_t *t)
{
    s_blinking = false;
}

static void blink(lv_timer_t *t)
{
    s_blinking = true;
    lv_timer_t *open = lv_timer_create(end_blink, 140, NULL);
    lv_timer_set_repeat_count(open, 1);
    lv_timer_set_period(s_blink_timer, 2500 + lv_rand(0, 3500));
}

static void hide_title(lv_timer_t *t)
{
    lv_obj_add_flag(s_title, LV_OBJ_FLAG_HIDDEN);
    lv_timer_pause(s_title_timer);
}

/* Display lock held. */
static void apply(const rascal_look_t *look)
{
    s_look = *look;
    lv_obj_set_style_image_recolor(s_body, lv_color_hex(look->tint), 0);
    lv_obj_set_style_image_recolor_opa(s_body, look->tint_amount, 0);
    lv_obj_set_style_image_opa(s_body, look->opacity, 0);
    for (int i = 0; i < 2; i++) lv_obj_set_style_image_opa(s_eyes[i], look->opacity, 0);
    lv_timer_set_period(s_frame_timer, look->period_ms / RASCAL_FRAMES);
}

static lv_obj_t *new_image(lv_obj_t *parent)
{
    lv_obj_t *o = lv_image_create(parent);
    lv_obj_remove_flag(o, LV_OBJ_FLAG_CLICKABLE);
    return o;
}

void face_init(void)
{
    s_ready = map_images();
    motion_init(&s_motion);
    bsp_display_lock(-1);
    lv_obj_t *screen = lv_screen_active();
    lv_obj_set_style_bg_color(screen, lv_color_black(), 0);
    lv_obj_set_style_bg_opa(screen, LV_OPA_COVER, 0);
    lv_obj_remove_flag(screen, LV_OBJ_FLAG_SCROLLABLE);

    s_body = new_image(screen);
    for (int i = 0; i < 2; i++) s_eyes[i] = new_image(screen);
    if (s_ready) {
        lv_image_set_src(s_body, &s_frames[0]);
        for (int i = 0; i < 2; i++) lv_image_set_src(s_eyes[i], &s_sprites[RASCAL_SPRITE_EYE_OPEN]);
    }

    s_title = lv_label_create(screen);
    lv_obj_set_style_text_color(s_title, lv_color_hex(0xE8E8F0), 0);
    lv_obj_align(s_title, LV_ALIGN_BOTTOM_MID, 0, -56);
    lv_obj_add_flag(s_title, LV_OBJ_FLAG_HIDDEN);

    s_dot = lv_obj_create(screen);
    lv_obj_remove_style_all(s_dot);
    lv_obj_set_size(s_dot, 10, 10);
    lv_obj_set_style_radius(s_dot, LV_RADIUS_CIRCLE, 0);
    lv_obj_set_style_bg_color(s_dot, lv_color_hex(0xFF8A3D), 0);
    lv_obj_set_style_bg_opa(s_dot, LV_OPA_COVER, 0);
    lv_obj_align(s_dot, LV_ALIGN_TOP_MID, 0, 36);
    lv_obj_add_flag(s_dot, LV_OBJ_FLAG_HIDDEN);

    s_frame_timer = lv_timer_create(next_frame, 350, NULL);
    s_blink_timer = lv_timer_create(blink, 3000, NULL);
    s_title_timer = lv_timer_create(hide_title, 4000, NULL);
    lv_timer_pause(s_title_timer);
    s_last_tick = lv_tick_get();
    if (s_ready) lv_timer_create(move, MOTION_TICK_MS, NULL);
    apply(&RASCAL_LOOKS[RASCAL_LOOK_IDLE]);
    place();
    bsp_display_unlock();
}

void face_set_state(face_state_t state)
{
    static const rascal_look_name_t LOOK_FOR[] = {
        [FACE_IDLE] = RASCAL_LOOK_IDLE,
        [FACE_LISTENING] = RASCAL_LOOK_LISTENING,
        [FACE_SENDING] = RASCAL_LOOK_SENDING,
        [FACE_GOT_IT] = RASCAL_LOOK_GOT_IT,
        [FACE_FAILED] = RASCAL_LOOK_FAILED,
    };
    bsp_display_lock(-1);
    s_centre = state == FACE_LISTENING || state == FACE_SENDING;
    if (state == FACE_LISTENING) lv_obj_add_flag(s_title, LV_OBJ_FLAG_HIDDEN);
    apply(&RASCAL_LOOKS[LOOK_FOR[state]]);
    bsp_display_unlock();
}

/* Same rule as moodLook() in design/pet/src/form.ts. */
void face_react(float valence, float energy, const char *short_title)
{
    if (valence < -1) valence = -1;
    if (valence > 1) valence = 1;
    if (energy < 0) energy = 0;
    if (energy > 1) energy = 1;
    rascal_look_t look = RASCAL_LOOKS[RASCAL_LOOK_IDLE];
    look.period_ms = (uint16_t)(RASCAL_MOOD_SLOWEST_MS - energy * (RASCAL_MOOD_SLOWEST_MS - RASCAL_MOOD_FASTEST_MS));
    look.tint = valence >= 0 ? RASCAL_MOOD_WARM : RASCAL_MOOD_COOL;
    look.tint_amount = (uint8_t)((valence < 0 ? -valence : valence) * RASCAL_MOOD_MAX_TINT);
    look.expression = valence >= RASCAL_MOOD_HAPPY_ABOVE ? RASCAL_EXPR_HAPPY
                    : valence <= RASCAL_MOOD_SAD_BELOW   ? RASCAL_EXPR_SAD
                                                         : RASCAL_EXPR_NEUTRAL;

    bsp_display_lock(-1);
    s_centre = false;
    apply(&look);
    if (short_title && short_title[0]) {
        lv_label_set_text(s_title, short_title);
        lv_obj_remove_flag(s_title, LV_OBJ_FLAG_HIDDEN);
        lv_timer_reset(s_title_timer);
        lv_timer_resume(s_title_timer);
    }
    bsp_display_unlock();
}

void face_set_offline(int offline)
{
    bsp_display_lock(-1);
    if (offline) lv_obj_remove_flag(s_dot, LV_OBJ_FLAG_HIDDEN);
    else lv_obj_add_flag(s_dot, LV_OBJ_FLAG_HIDDEN);
    bsp_display_unlock();
}
