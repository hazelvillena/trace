#include "app/app.h"
#include "bsp/esp-bsp.h"
#include "capture/outbox.h"
#include "nvs_flash.h"

void app_main(void)
{
    esp_err_t err = nvs_flash_init();
    if (err == ESP_ERR_NVS_NO_FREE_PAGES || err == ESP_ERR_NVS_NEW_VERSION_FOUND) {
        nvs_flash_erase();
        nvs_flash_init();
    }
    outbox_init();
    bsp_display_start();
    bsp_display_brightness_set(80);
    app_start();
}
