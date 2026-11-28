#include "audio/mic.h"

#include <string.h>
#include "bsp/esp-bsp.h"
#include "esp_codec_dev.h"
#include "esp_heap_caps.h"
#include "esp_log.h"
#include "freertos/FreeRTOS.h"
#include "freertos/semphr.h"
#include "freertos/task.h"
#include "sdkconfig.h"

static const char *TAG = "mic";

#define CHUNK_FRAMES 512
#define WAV_HEADER 44
#define MAX_SAMPLES (MIC_SAMPLE_RATE * CONFIG_TRACE_MAX_RECORD_S)

static esp_codec_dev_handle_t s_dev;
static int16_t *s_samples; /* mono, PSRAM */
static volatile size_t s_count;
static volatile bool s_recording;
static TaskHandle_t s_task;
static SemaphoreHandle_t s_done;

static void record_task(void *arg)
{
    int16_t frame[CHUNK_FRAMES * 2]; /* stereo in */
    for (;;) {
        ulTaskNotifyTake(pdTRUE, portMAX_DELAY);
        while (s_recording && s_count < MAX_SAMPLES) {
            if (esp_codec_dev_read(s_dev, frame, sizeof frame) != ESP_CODEC_DEV_OK) break;
            for (int i = 0; i < CHUNK_FRAMES && s_count < MAX_SAMPLES; i++) {
                s_samples[s_count++] = (int16_t)(((int32_t)frame[2 * i] + frame[2 * i + 1]) / 2);
            }
        }
        xSemaphoreGive(s_done);
    }
}

void mic_init(void)
{
    s_dev = bsp_audio_codec_microphone_init();
    s_samples = heap_caps_malloc(MAX_SAMPLES * sizeof(int16_t), MALLOC_CAP_SPIRAM);
    s_done = xSemaphoreCreateBinary();
    if (!s_dev || !s_samples) {
        ESP_LOGE(TAG, "microphone not available");
        return;
    }
    /* Opened once and kept open: listening starts instantly on every hold. */
    esp_codec_dev_sample_info_t fs = { .sample_rate = MIC_SAMPLE_RATE, .channel = 2, .bits_per_sample = 16 };
    esp_codec_dev_open(s_dev, &fs);
    esp_codec_dev_set_in_gain(s_dev, 30.0f);
    xTaskCreatePinnedToCore(record_task, "mic", 6144, NULL, 6, &s_task, 1);
}

void mic_start(void)
{
    if (!s_dev || s_recording) return;
    s_count = 0;
    s_recording = true;
    xTaskNotifyGive(s_task);
}

static void put32(uint8_t *p, uint32_t v) { memcpy(p, &v, 4); }
static void put16(uint8_t *p, uint16_t v) { memcpy(p, &v, 2); }

uint8_t *mic_take(size_t *wav_len, uint32_t *duration_ms)
{
    if (!s_recording) return NULL;
    s_recording = false;
    xSemaphoreTake(s_done, pdMS_TO_TICKS(2000));

    size_t data = s_count * sizeof(int16_t);
    uint8_t *wav = heap_caps_malloc(WAV_HEADER + data, MALLOC_CAP_SPIRAM);
    if (!wav) return NULL;
    memcpy(wav, "RIFF", 4); put32(wav + 4, 36 + data); memcpy(wav + 8, "WAVEfmt ", 8);
    put32(wav + 16, 16); put16(wav + 20, 1); put16(wav + 22, 1);
    put32(wav + 24, MIC_SAMPLE_RATE); put32(wav + 28, MIC_SAMPLE_RATE * 2);
    put16(wav + 32, 2); put16(wav + 34, 16);
    memcpy(wav + 36, "data", 4); put32(wav + 40, data);
    memcpy(wav + WAV_HEADER, s_samples, data);

    *wav_len = WAV_HEADER + data;
    *duration_ms = (uint32_t)(s_count * 1000 / MIC_SAMPLE_RATE);
    ESP_LOGI(TAG, "recorded %lu ms", (unsigned long)*duration_ms);
    return wav;
}
