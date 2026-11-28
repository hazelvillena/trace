idf_component_register(
    SRCS
        "main.c"
        "app/app.c"
        "audio/mic.c"
        "capture/capture.c"
        "capture/outbox.c"
        "net/clock.c"
        "net/inbox.c"
        "net/sender.c"
        "net/wifi.c"
        "rascal/face.c"
        "rascal/hold.c"
        "rascal/motion.c"
    INCLUDE_DIRS "."
    PRIV_REQUIRES esp_partition esp_wifi esp_netif esp_event esp_http_client esp_timer nvs_flash spiffs
)
