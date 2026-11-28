#include "rascal/hold.h"

#include "bsp/esp-bsp.h"
#include "lvgl.h"
#include "sdkconfig.h"

static hold_callbacks_t s_cb;
static bool s_listening;

static void on_event(lv_event_t *e)
{
    switch (lv_event_get_code(e)) {
    case LV_EVENT_LONG_PRESSED:
        s_listening = true;
        if (s_cb.on_hold_start) s_cb.on_hold_start();
        break;
    case LV_EVENT_RELEASED:
    case LV_EVENT_PRESS_LOST:
        if (s_listening) {
            s_listening = false;
            if (s_cb.on_hold_end) s_cb.on_hold_end();
        }
        break;
    default:
        break;
    }
}

void hold_init(const hold_callbacks_t *callbacks)
{
    s_cb = *callbacks;
    bsp_display_lock(-1);
    lv_indev_set_long_press_time(bsp_display_get_input_dev(), CONFIG_TRACE_HOLD_MS);
    lv_obj_t *screen = lv_screen_active();
    lv_obj_add_flag(screen, LV_OBJ_FLAG_CLICKABLE);
    lv_obj_add_event_cb(screen, on_event, LV_EVENT_ALL, NULL);
    bsp_display_unlock();
}
