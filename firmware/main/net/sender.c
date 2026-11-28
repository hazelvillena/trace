#include "net/sender.h"

#include <stdlib.h>
#include "capture/capture.h"
#include "capture/outbox.h"
#include "esp_log.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "net/clock.h"
#include "net/wifi.h"

static const char *TAG = "sender";
static sender_callbacks_t s_cb;
static TaskHandle_t s_task;
static bool s_reachable = true;

static void set_reachable(bool reachable)
{
    if (reachable == s_reachable) return;
    s_reachable = reachable;
    if (s_cb.on_reachable) s_cb.on_reachable(reachable);
}

/* When it was said: the wall clock at capture, or worked out from uptime if the clock came later. */
static int64_t captured_at(const outbox_item_t *item)
{
    if (item->captured_at_ms) return item->captured_at_ms;
    if (item->boot == outbox_boot()) return clock_now_ms() - (clock_uptime_ms() - item->uptime_ms);
    return clock_now_ms(); /* captured before a reboot with no clock: best we know */
}

static void follow(const char *id)
{
    ack_t ack;
    for (int i = 0; i < 180; i++) {
        vTaskDelay(pdMS_TO_TICKS(1000));
        if (inbox_ack(id, &ack) == 200 && ack.status != ACK_RECEIVED) {
            if (s_cb.on_filed) s_cb.on_filed(&ack);
            return;
        }
    }
    ESP_LOGW(TAG, "%s not filed after 3 minutes", id);
}

static bool send_one(void)
{
    outbox_item_t item;
    if (!outbox_peek(&item)) return false;
    uint8_t *wav = outbox_read_audio(&item);
    if (!wav) {
        ESP_LOGE(TAG, "unreadable capture %s, dropping", item.name);
        outbox_remove(&item);
        return true;
    }
    int64_t at = captured_at(&item);
    char id[27], json[512];
    capture_new_id(at, id);
    capture_json(json, sizeof json, id, at, item.duration_ms, item.bytes);

    ack_t ack;
    int status = inbox_send(json, wav, item.bytes, &ack);
    free(wav);
    if (status == 0 || status >= 500) {
        set_reachable(false);
        return false; /* keep it, try later */
    }
    set_reachable(true);
    outbox_remove(&item); /* the inbox has it, or refused it for good (4xx) */
    if (status >= 400 && status != 422) {
        ESP_LOGE(TAG, "inbox refused %s (%d)", id, status);
        return true;
    }
    ESP_LOGI(TAG, "sent %s (%d)", id, status);
    if (s_cb.on_received) s_cb.on_received();
    if (ack.status == ACK_RECEIVED) follow(id);
    else if (s_cb.on_filed) s_cb.on_filed(&ack);
    return true;
}

static void sender_task(void *arg)
{
    for (;;) {
        ulTaskNotifyTake(pdTRUE, pdMS_TO_TICKS(10000));
        if (!wifi_connected() || !clock_is_set()) {
            if (outbox_count()) set_reachable(false);
            continue;
        }
        while (send_one()) {}
    }
}

void sender_start(const sender_callbacks_t *callbacks)
{
    s_cb = *callbacks;
    xTaskCreate(sender_task, "sender", 8192, NULL, 4, &s_task);
}

void sender_kick(void)
{
    if (s_task) xTaskNotifyGive(s_task);
}
