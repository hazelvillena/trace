#include "app/app.h"

#include <stdlib.h>
#include <string.h>
#include "audio/mic.h"
#include "capture/outbox.h"
#include "esp_log.h"
#include "freertos/FreeRTOS.h"
#include "freertos/queue.h"
#include "net/clock.h"
#include "net/sender.h"
#include "net/wifi.h"
#include "rascal/face.h"
#include "rascal/hold.h"

static const char *TAG = "app";

/* Shorter than this is a slip of the finger, not a thought. */
#define MIN_RECORDING_MS 700

typedef enum { EV_HOLD_START, EV_HOLD_END, EV_RECEIVED, EV_FILED, EV_REACHABLE, EV_UNREACHABLE } event_kind_t;
typedef struct {
    event_kind_t kind;
    ack_t ack;
} event_t;

static QueueHandle_t s_events;

static void post(event_kind_t kind, const ack_t *ack)
{
    event_t ev = { .kind = kind };
    if (ack) ev.ack = *ack;
    xQueueSend(s_events, &ev, 0);
}

static void on_hold_start(void) { post(EV_HOLD_START, NULL); }
static void on_hold_end(void) { post(EV_HOLD_END, NULL); }
static void on_received(void) { post(EV_RECEIVED, NULL); }
static void on_filed(const ack_t *ack) { post(EV_FILED, ack); }
static void on_reachable(bool reachable) { post(reachable ? EV_REACHABLE : EV_UNREACHABLE, NULL); }

static void settle(uint32_t ms)
{
    vTaskDelay(pdMS_TO_TICKS(ms));
    face_set_state(FACE_IDLE);
}

static void keep_recording(void)
{
    size_t len;
    uint32_t duration;
    uint8_t *wav = mic_take(&len, &duration);
    if (!wav || duration < MIN_RECORDING_MS) {
        free(wav);
        face_set_state(FACE_IDLE);
        return;
    }
    bool kept = outbox_put(wav, len, duration);
    free(wav);
    if (!kept) {
        face_set_state(FACE_FAILED);
        settle(2000);
        return;
    }
    if (wifi_connected() && clock_is_set()) {
        face_set_state(FACE_SENDING);
    } else {
        /* Kept on the board; it goes out when the inbox is reachable (ADR 0015). */
        face_set_state(FACE_GOT_IT);
        face_set_offline(1);
        settle(1500);
    }
    sender_kick();
}

static void app_task(void *arg)
{
    event_t ev;
    for (;;) {
        if (xQueueReceive(s_events, &ev, portMAX_DELAY) != pdTRUE) continue;
        switch (ev.kind) {
        case EV_HOLD_START:
            ESP_LOGI(TAG, "listening");
            face_set_state(FACE_LISTENING);
            mic_start();
            break;
        case EV_HOLD_END:
            ESP_LOGI(TAG, "let go");
            keep_recording();
            break;
        case EV_RECEIVED:
            face_set_state(FACE_GOT_IT);
            break;
        case EV_FILED:
            if (ev.ack.status == ACK_READY) {
                ESP_LOGI(TAG, "filed \"%s\" (%s)", ev.ack.title, ev.ack.kind);
                face_react(ev.ack.valence, ev.ack.energy, ev.ack.title);
            } else {
                ESP_LOGW(TAG, "could not file it");
                face_set_state(FACE_FAILED);
                settle(2500);
            }
            break;
        case EV_REACHABLE:
            face_set_offline(0);
            break;
        case EV_UNREACHABLE:
            face_set_offline(1);
            break;
        }
    }
}

void app_start(void)
{
    s_events = xQueueCreate(16, sizeof(event_t));
    face_init();
    face_set_offline(outbox_count() > 0);
    mic_init();
    hold_init(&(hold_callbacks_t){ .on_hold_start = on_hold_start, .on_hold_end = on_hold_end });
    wifi_start();
    clock_start();
    sender_start(&(sender_callbacks_t){ .on_received = on_received, .on_filed = on_filed, .on_reachable = on_reachable });
    xTaskCreate(app_task, "app", 8192, NULL, 5, NULL);
    ESP_LOGI(TAG, "Rascal is awake");
}
