#include "net/clock.h"

#include <sys/time.h>
#include <time.h>
#include "esp_log.h"
#include "esp_netif_sntp.h"
#include "esp_timer.h"

/* Anything before 2025 means the clock was never set. */
#define EARLIEST_MS 1735689600000LL

void clock_start(void)
{
    esp_sntp_config_t cfg = ESP_NETIF_SNTP_DEFAULT_CONFIG("pool.ntp.org");
    esp_netif_sntp_init(&cfg);
}

int64_t clock_now_ms(void)
{
    struct timeval tv;
    gettimeofday(&tv, NULL);
    return (int64_t)tv.tv_sec * 1000 + tv.tv_usec / 1000;
}

bool clock_is_set(void)
{
    return clock_now_ms() > EARLIEST_MS;
}

int64_t clock_uptime_ms(void)
{
    return esp_timer_get_time() / 1000;
}

void clock_format_iso(int64_t epoch_ms, char out[21])
{
    time_t secs = (time_t)(epoch_ms / 1000);
    struct tm tm;
    gmtime_r(&secs, &tm);
    strftime(out, 21, "%Y-%m-%dT%H:%M:%SZ", &tm);
}
