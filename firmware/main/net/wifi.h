#pragma once
#include <stdbool.h>

/** Joins the configured Wi-Fi and keeps rejoining forever. Returns at once. */
void wifi_start(void);
bool wifi_connected(void);
