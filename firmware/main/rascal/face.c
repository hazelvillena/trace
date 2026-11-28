#include "rascal/face.h"

#include <math.h>
#include "bsp/esp-bsp.h"
#include "lvgl.h"

#define BODY 190
#define EYE_W 22
#define EYE_H 30

static lv_obj_t *s_body, *s_eye_l, *s_eye_r, *s_title, *s_dot;
static lv_anim_t s_breath;
static lv_timer_t *s_blink_timer, *s_title_timer;

/* The palette is data for Stage D's design/pet; kept here until then. */
static const lv_color_t COLOR_IDLE = LV_COLOR_MAKE(0xB8, 0xC8, 0xFF);   /* soft periwinkle */
static const lv_color_t COLOR_LISTEN = LV_COLOR_MAKE(0xFF, 0xF1, 0xD6); /* warm white */
static const lv_color_t COLOR_FAILED = LV_COLOR_MAKE(0x5A, 0x60, 0x78);

static void set_scale(void *obj, int32_t v)
{
    lv_obj_set_style_transform_scale(obj, v, 0);
}

static void set_eye_height(lv_obj_t *eye, int32_t h)
{
    lv_obj_set_height(eye, h);
}

static void blink_anim_cb(void *var, int32_t v)
{
    LV_UNUSED(var);
    set_eye_height(s_eye_l, v);
    set_eye_height(s_eye_r, v);
}

static void blink(lv_timer_t *t)
{
    LV_UNUSED(t);
    lv_anim_t a;
    lv_anim_init(&a);
    lv_anim_set_exec_cb(&a, blink_anim_cb);
    lv_anim_set_values(&a, EYE_H, 3);
    lv_anim_set_duration(&a, 90);
    lv_anim_set_playback_duration(&a, 120);
    lv_anim_start(&a);
    lv_timer_set_period(s_blink_timer, 2500 + (lv_rand(0, 3500)));
}

static void breathe(uint32_t period_ms, int32_t from, int32_t to)
{
    lv_anim_delete(s_body, set_scale);
    lv_anim_init(&s_breath);
    lv_anim_set_var(&s_breath, s_body);
    lv_anim_set_exec_cb(&s_breath, set_scale);
    lv_anim_set_values(&s_breath, from, to);
    lv_anim_set_duration(&s_breath, period_ms / 2);
    lv_anim_set_playback_duration(&s_breath, period_ms / 2);
    lv_anim_set_repeat_count(&s_breath, LV_ANIM_REPEAT_INFINITE);
    lv_anim_set_path_cb(&s_breath, lv_anim_path_ease_in_out);
    lv_anim_start(&s_breath);
}

static void glow(lv_color_t color, int32_t spread, lv_opa_t opa)
{
    lv_obj_set_style_bg_color(s_body, color, 0);
    lv_obj_set_style_shadow_color(s_body, color, 0);
    lv_obj_set_style_shadow_width(s_body, spread, 0);
    lv_obj_set_style_shadow_opa(s_body, opa, 0);
}

static lv_obj_t *make_eye(int32_t x)
{
    lv_obj_t *eye = lv_obj_create(s_body);
    lv_obj_remove_style_all(eye);
    lv_obj_set_size(eye, EYE_W, EYE_H);
    lv_obj_set_style_radius(eye, LV_RADIUS_CIRCLE, 0);
    lv_obj_set_style_bg_color(eye, lv_color_black(), 0);
    lv_obj_set_style_bg_opa(eye, LV_OPA_COVER, 0);
    lv_obj_align(eye, LV_ALIGN_CENTER, x, -14);
    return eye;
}

static void hide_title(lv_timer_t *t)
{
    LV_UNUSED(t);
    lv_obj_add_flag(s_title, LV_OBJ_FLAG_HIDDEN);
}

void face_init(void)
{
    bsp_display_lock(-1);
    lv_obj_t *screen = lv_screen_active();
    lv_obj_set_style_bg_color(screen, lv_color_black(), 0);
    lv_obj_set_style_bg_opa(screen, LV_OPA_COVER, 0);
    lv_obj_remove_flag(screen, LV_OBJ_FLAG_SCROLLABLE);

    s_body = lv_obj_create(screen);
    lv_obj_remove_style_all(s_body);
    lv_obj_set_size(s_body, BODY, BODY);
    lv_obj_set_style_radius(s_body, LV_RADIUS_CIRCLE, 0);
    lv_obj_set_style_bg_opa(s_body, LV_OPA_COVER, 0);
    lv_obj_set_style_transform_pivot_x(s_body, BODY / 2, 0);
    lv_obj_set_style_transform_pivot_y(s_body, BODY / 2, 0);
    lv_obj_remove_flag(s_body, LV_OBJ_FLAG_CLICKABLE);
    lv_obj_center(s_body);

    s_eye_l = make_eye(-30);
    s_eye_r = make_eye(30);

    s_title = lv_label_create(screen);
    lv_obj_set_style_text_color(s_title, lv_color_hex(0xE8E8F0), 0);
    lv_obj_align(s_title, LV_ALIGN_BOTTOM_MID, 0, -70);
    lv_obj_add_flag(s_title, LV_OBJ_FLAG_HIDDEN);

    s_dot = lv_obj_create(screen);
    lv_obj_remove_style_all(s_dot);
    lv_obj_set_size(s_dot, 10, 10);
    lv_obj_set_style_radius(s_dot, LV_RADIUS_CIRCLE, 0);
    lv_obj_set_style_bg_color(s_dot, lv_color_hex(0xFF8A3D), 0);
    lv_obj_set_style_bg_opa(s_dot, LV_OPA_COVER, 0);
    lv_obj_align(s_dot, LV_ALIGN_TOP_MID, 0, 36);
    lv_obj_add_flag(s_dot, LV_OBJ_FLAG_HIDDEN);

    s_blink_timer = lv_timer_create(blink, 3000, NULL);
    s_title_timer = lv_timer_create(hide_title, 4000, NULL);
    lv_timer_pause(s_title_timer);
    bsp_display_unlock();

    face_set_state(FACE_IDLE);
}

void face_set_state(face_state_t state)
{
    bsp_display_lock(-1);
    switch (state) {
    case FACE_IDLE:
        glow(COLOR_IDLE, 60, LV_OPA_60);
        breathe(4200, 248, 268);
        break;
    case FACE_LISTENING:
        glow(COLOR_LISTEN, 110, LV_OPA_80);
        breathe(900, 285, 300);
        lv_obj_add_flag(s_title, LV_OBJ_FLAG_HIDDEN);
        break;
    case FACE_SENDING:
        glow(COLOR_LISTEN, 70, LV_OPA_50);
        breathe(600, 236, 250);
        break;
    case FACE_GOT_IT:
        glow(COLOR_IDLE, 90, LV_OPA_70);
        breathe(1600, 256, 280);
        break;
    case FACE_FAILED:
        glow(COLOR_FAILED, 30, LV_OPA_40);
        breathe(6000, 230, 238);
        break;
    }
    bsp_display_unlock();
}

void face_react(float valence, float energy, const char *short_title)
{
    /* Positive leans warm orange, negative leans cool blue; energy sets the pace. */
    float t = (valence + 1.0f) / 2.0f;
    lv_color_t mood = lv_color_mix(lv_color_hex(0xFF9A4D), lv_color_hex(0x5B8CFF), (uint8_t)(t * 255));
    uint32_t period = (uint32_t)(4200 - energy * 2800);

    bsp_display_lock(-1);
    glow(mood, 90, LV_OPA_70);
    breathe(period, 248, 272);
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
