#include "capture/outbox.h"

#include <dirent.h>
#include <stdio.h>
#include <string.h>
#include "bsp/esp-bsp.h"
#include "esp_heap_caps.h"
#include "esp_log.h"
#include "esp_random.h"
#include "net/clock.h"
#include "sdkconfig.h"

static const char *TAG = "outbox";
#define OUTBOX_DIR CONFIG_BSP_SPIFFS_MOUNT_POINT

static uint32_t s_boot;

static void path(char *out, size_t size, const char *name, const char *ext)
{
    snprintf(out, size, OUTBOX_DIR "/%s.%s", name, ext);
}

bool outbox_init(void)
{
    s_boot = esp_random();
    if (bsp_spiffs_mount() != ESP_OK) {
        ESP_LOGE(TAG, "could not mount storage");
        return false;
    }
    ESP_LOGI(TAG, "%d capture(s) waiting", outbox_count());
    return true;
}

uint32_t outbox_boot(void)
{
    return s_boot;
}

bool outbox_put(const uint8_t *wav, size_t len, uint32_t duration_ms)
{
    outbox_item_t item = {
        .captured_at_ms = clock_is_set() ? clock_now_ms() : 0,
        .uptime_ms = clock_uptime_ms(),
        .boot = s_boot,
        .duration_ms = duration_ms,
        .bytes = len,
    };
    /* Names sort by capture order within a boot; the time prefix keeps them apart across boots. */
    snprintf(item.name, sizeof item.name, "%08lx%05lx", (unsigned long)(item.uptime_ms / 1000), (unsigned long)(esp_random() & 0xfffff));

    char p[64];
    path(p, sizeof p, item.name, "wav");
    FILE *f = fopen(p, "wb");
    if (!f) return false;
    bool ok = fwrite(wav, 1, len, f) == len;
    fclose(f);
    path(p, sizeof p, item.name, "meta");
    f = fopen(p, "wb");
    ok = ok && f && fwrite(&item, sizeof item, 1, f) == 1;
    if (f) fclose(f);
    if (!ok) ESP_LOGE(TAG, "could not keep capture (storage full?)");
    return ok;
}

bool outbox_peek(outbox_item_t *item)
{
    DIR *d = opendir(OUTBOX_DIR);
    if (!d) return false;
    char best[16] = "";
    struct dirent *e;
    while ((e = readdir(d))) {
        const char *dot = strrchr(e->d_name, '.');
        if (!dot || strcmp(dot, ".meta") != 0 || (size_t)(dot - e->d_name) >= sizeof best) continue;
        char stem[16];
        snprintf(stem, sizeof stem, "%.*s", (int)(dot - e->d_name), e->d_name);
        if (!best[0] || strcmp(stem, best) < 0) strcpy(best, stem);
    }
    closedir(d);
    if (!best[0]) return false;
    char p[64];
    path(p, sizeof p, best, "meta");
    FILE *f = fopen(p, "rb");
    bool ok = f && fread(item, sizeof *item, 1, f) == 1;
    if (f) fclose(f);
    return ok;
}

uint8_t *outbox_read_audio(const outbox_item_t *item)
{
    char p[64];
    path(p, sizeof p, item->name, "wav");
    FILE *f = fopen(p, "rb");
    if (!f) return NULL;
    uint8_t *buf = heap_caps_malloc(item->bytes, MALLOC_CAP_SPIRAM);
    bool ok = buf && fread(buf, 1, item->bytes, f) == item->bytes;
    fclose(f);
    if (!ok) { free(buf); return NULL; }
    return buf;
}

void outbox_remove(const outbox_item_t *item)
{
    char p[64];
    path(p, sizeof p, item->name, "wav");
    remove(p);
    path(p, sizeof p, item->name, "meta");
    remove(p);
}

int outbox_count(void)
{
    DIR *d = opendir(OUTBOX_DIR);
    if (!d) return 0;
    int n = 0;
    struct dirent *e;
    while ((e = readdir(d))) {
        const char *dot = strrchr(e->d_name, '.');
        if (dot && strcmp(dot, ".meta") == 0) n++;
    }
    closedir(d);
    return n;
}
