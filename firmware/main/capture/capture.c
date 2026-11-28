#include "capture/capture.h"

#include <stdio.h>
#include <string.h>
#include "esp_mac.h"
#include "esp_random.h"
#include "net/clock.h"
#include "sdkconfig.h"

#define FIRMWARE_VERSION "0.1.0"

static const char CROCKFORD[] = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

void capture_new_id(int64_t epoch_ms, char out[27])
{
    uint64_t t = (uint64_t)epoch_ms;
    for (int i = 9; i >= 0; i--) { out[i] = CROCKFORD[t & 31]; t >>= 5; }
    for (int i = 10; i < 26; i++) out[i] = CROCKFORD[esp_random() & 31];
    out[26] = '\0';
}

void capture_device_id(char out[17])
{
    uint8_t mac[6];
    esp_read_mac(mac, ESP_MAC_WIFI_STA);
    snprintf(out, 17, "dev_%02x%02x%02x%02x%02x%02x", mac[0], mac[1], mac[2], mac[3], mac[4], mac[5]);
}

int capture_json(char *out, size_t size, const char *id, int64_t captured_at_ms, uint32_t duration_ms, size_t audio_bytes)
{
    char device[17], at[21];
    capture_device_id(device);
    clock_format_iso(captured_at_ms, at);
    int n = snprintf(out, size,
        "{\"id\":\"%s\",\"schemaVersion\":1,\"deviceId\":\"%s\",\"firmware\":\"%s\","
        "\"capturedAt\":\"%s\",\"timezone\":\"%s\",\"durationMs\":%lu,\"trigger\":\"hold\","
        "\"audio\":{\"format\":\"wav\",\"sampleRateHz\":16000,\"channels\":1,\"bytes\":%lu}}",
        id, device, FIRMWARE_VERSION, at, CONFIG_TRACE_TIMEZONE,
        (unsigned long)(duration_ms ? duration_ms : 1), (unsigned long)audio_bytes);
    return (n < 0 || (size_t)n >= size) ? -1 : n;
}

int capture_base64url(const char *in, size_t in_len, char *out, size_t out_size)
{
    static const char ALPHA[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    size_t o = 0;
    for (size_t i = 0; i < in_len; i += 3) {
        uint32_t v = (uint8_t)in[i] << 16;
        if (i + 1 < in_len) v |= (uint8_t)in[i + 1] << 8;
        if (i + 2 < in_len) v |= (uint8_t)in[i + 2];
        int chars = (i + 2 < in_len) ? 4 : (i + 1 < in_len) ? 3 : 2;
        if (o + chars >= out_size) return -1;
        for (int k = 0; k < chars; k++) out[o++] = ALPHA[(v >> (18 - 6 * k)) & 63];
    }
    out[o] = '\0';
    return (int)o;
}
