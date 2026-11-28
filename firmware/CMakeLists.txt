# Rascal firmware (ESP-IDF >= 6.1). See README.md.
cmake_minimum_required(VERSION 3.22)

# Private settings (Wi-Fi, inbox token) live in sdkconfig.defaults.local, never committed.
if(EXISTS "${CMAKE_CURRENT_LIST_DIR}/sdkconfig.defaults.local")
    set(SDKCONFIG_DEFAULTS "sdkconfig.defaults;sdkconfig.defaults.local")
endif()

set(RASCAL_FRAMES "${CMAKE_CURRENT_LIST_DIR}/main/rascal/generated/rascal_frames.bin")
if(NOT EXISTS "${RASCAL_FRAMES}")
    message(FATAL_ERROR "Rascal's frames are missing. From the repo root, run: npm run pet:assets")
endif()

include($ENV{IDF_PATH}/tools/cmake/project.cmake)
project(rascal)

# `idf.py flash` also writes Rascal's frames into their partition.
esptool_py_flash_to_partition(flash "rascal" "${RASCAL_FRAMES}")
