# Rascal firmware (ESP-IDF >= 6.1). See README.md.
cmake_minimum_required(VERSION 3.22)

# Private settings (Wi-Fi, inbox token) live in sdkconfig.defaults.local, never committed.
if(EXISTS "${CMAKE_CURRENT_LIST_DIR}/sdkconfig.defaults.local")
    set(SDKCONFIG_DEFAULTS "sdkconfig.defaults;sdkconfig.defaults.local")
endif()

include($ENV{IDF_PATH}/tools/cmake/project.cmake)
project(rascal)
